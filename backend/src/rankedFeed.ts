import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { catalog, card } from "./catalog.ts";
import { uuidParam } from "./database.ts";
import { ApiFailure } from "./http.ts";
import {
  pick,
  record,
  initialHistory,
  organic,
  type Entry,
  type History,
} from "./rank.ts";
import { marketFor, candidates, type Market } from "./candidates.ts";

type Page = ReturnType<typeof S.Feed.parse>;
type Chunk = { items: Entry[]; next?: string; boundary?: Entry };
// Only natural entries are packed. Their score and all tie-breakers are frozen.
type Natural = [
  string,
  string | null,
  Entry["area"],
  number,
  number,
  number,
  number,
];
function pack(x: Entry): Natural {
  return [
    x.id,
    x.shopId,
    x.area,
    x.natural,
    x.distance,
    x.quality,
    Date.parse(x.publishedAt),
  ];
}
function unpack([
  id,
  shopId,
  area,
  natural,
  distance,
  quality,
  ms,
]: Natural): Entry {
  return {
    id,
    shopId,
    area,
    natural,
    total: natural,
    distance,
    quality,
    publishedAt: new Date(ms).toISOString(),
    campaignId: null,
  };
}
type State = Chunk & { history: History; fallback: boolean; started: string };
const invalid = () => new ApiFailure(400, "FILTER");
const batch = 64;

// Freeze the natural tail once. Only live contenders, the rare overseas slot
// and one small natural buffer travel with the cursor. No quadratic tail rewrites.
async function freeze(
  tx: postgres.TransactionSql,
  entries: Entry[],
  rare: boolean,
  audience: string,
  started: string,
): Promise<Chunk> {
  const items: Entry[] = [],
    rest: Entry[] = [];
  entries.forEach((entry, i) => {
    if (i < batch || entry.campaignId || (rare && entry.area === "foreign"))
      items.push(entry);
    else rest.push(entry);
  });
  let next: string | undefined;
  if (rest.length) {
    const chunks = [];
    for (let end = rest.length; end > 0;) {
      const start = Math.floor((end - 1) / batch) * batch;
      const id = crypto.randomUUID();
      chunks.push({
        id,
        items: {
          items: rest.slice(start, end).map(pack),
          next,
          boundary: rest[end],
        },
      });
      next = id;
      end = start;
    }
    await tx`insert into trip.snapshots(id,audience,created_at,items)
   select id,${"tail:" + audience},${started},items from jsonb_to_recordset(${JSON.stringify(chunks)}::text::jsonb) as t(id uuid,items jsonb)`;
  }
  return { items, next, boundary: rest[0] };
}
async function refill(
  tx: postgres.TransactionSql,
  state: State,
  audience: string,
) {
  if (!state.next) return;
  const [tail] =
    await tx`select items from trip.snapshots where id=${state.next} and audience=${"tail:" + audience} and created_at>now()-interval '10 minutes'`;
  if (!tail) throw invalid();
  const chunk = tail.items as Omit<Chunk, "items"> & { items: Natural[] };
  state.next = chunk.next;
  state.boundary = chunk.boundary;
  state.items.push(...chunk.items.map(unpack));
  state.items.sort(organic);
}
async function promote(
  tx: postgres.TransactionSql,
  item: Entry,
  market: Market,
  value: S.Card,
  user?: string,
) {
  const city = market.selected;
  if (!city?.cityId) return false;
  const [plan] = await tx`select id,mode,remaining from trip.campaigns
 where id=${item.campaignId} and target_city=${city.cityId} and post_id=${item.id} and shop_id=${item.shopId}
 and status='active' and expires_at>clock_timestamp() and remaining>0 and locked_minor>=unit_minor
 and (mode<>'time' or last_tick+remaining*interval '1 minute'>clock_timestamp()) for update skip locked`;
  if (!plan) return false;
  if (plan.mode === "impression") {
    if (!user) return false;
    const [reserved] =
      await tx`insert into trip.impressions(campaign_id,post_id,user_id,local_day)
  select ${plan.id},${item.id},${user},(now() at time zone (select coalesce(billing_timezone,case country_id when 'jp' then 'Asia/Tokyo' when 'cn' then 'Asia/Shanghai' else 'UTC' end) from trip.cities where id=${city.cityId}))::date
  where (select count(*) from trip.impressions where campaign_id=${plan.id} and confirmed_at is null and created_at>now()-interval '2 minutes')<${plan.remaining}
  on conflict do nothing returning id`;
    if (!reserved) return false;
    value.impressionId = reserved.id;
  }
  value.promoted = true;
  return true;
}

export async function rankedFeed(
  sql: postgres.Sql,
  q: S.Query,
  user?: string,
): Promise<Page> {
  const market = await marketFor(sql, q);
  const limit = Number(q.limit ?? 20);
  const audience = JSON.stringify([
    "v2",
    user ?? "guest",
    q.regionId,
    market.selected?.cityId,
    q.locale,
    q.surface,
    q.mode,
    q.categoryId,
    q.channelId,
    ...[q.lat, q.lng].map((x) => (x ? Number(x).toFixed(2) : null)),
    limit,
  ]);
  let fallback = false;
  let initial: Entry[] = [];
  if (!q.cursor) {
    initial = await candidates(sql, q, market, user);
    if (q.mode === "nearby" && !initial.length) {
      fallback = true;
      initial = await candidates(sql, { ...q, mode: "city" }, market, user);
    }
  }
  return sql.begin(async (tx) => {
    let state: State;
    if (q.cursor) {
      const [snapshot] =
        await tx`select items from trip.snapshots where id=${uuidParam(q.cursor)} and audience=${audience}
    and created_at>now()-interval '10 minutes' for update`;
      if (!snapshot) throw invalid();
      if (snapshot.items.page) {
        const page: Page = snapshot.items.page;
        if (!page.items.length) return page;
        const visible = await load(
          tx,
          page.items.map((i) => i.id),
          !!snapshot.items.fallback,
        );
        return {
          ...page,
          items: page.items
            .filter((i) => visible.has(i.id))
            .map((i) => {
              const row = visible.get(i.id)!;
              if (
                i.promoted &&
                (!row.campaign_id ||
                  row.campaign_id !== snapshot.items.plans[i.id])
              )
                return format(row, !!snapshot.items.fallback);
              return {
                ...format(row, !!snapshot.items.fallback),
                promoted: i.promoted,
                impressionId: i.impressionId,
              };
            }),
        };
      }
      state = snapshot.items;
    } else {
      const foreign = initial.filter((x) => x.area === "foreign").length;
      const rare =
        q.mode === "city" && !q.categoryId && foreign > 0 && foreign <= 3;
      const started = new Date().toISOString();
      state = {
        ...(await freeze(tx, initial, rare, audience, started)),
        fallback,
        started,
        history: initialHistory(rare),
      };
    }
    const items: S.Card[] = [];
    const plans: Record<string, string | null> = {};
    const hydrate = new Map<
      string,
      Awaited<ReturnType<typeof catalog>>[number]
    >();
    while (items.length < limit && (state.items.length || state.next)) {
      const left = limit - items.length;
      if (
        state.next &&
        state.items.filter(
          (e) => !state.boundary || organic(e, state.boundary) < 0,
        ).length < left
      )
        await refill(tx, state, audience);
      const { item, promoted } = pick(state.items, state.history);
      if (
        !hydrate.has(item.id) ||
        (promoted && !hydrate.has(state.items[0].id))
      ) {
        // Predict this page, fetch all required rich cards in one indexed batch.
        const preview = state.items.slice();
        const history: History = {
          ...state.history,
          shops: { ...state.history.shops },
        };
        // Recheck the displaced organic winner even for a one-card page.
        const requested = new Set<string>();
        for (let i = 0; i < left && preview.length; i++) {
          const choice = pick(preview, history);
          record(history, choice.item, choice.promoted);
          if (choice.promoted && !hydrate.has(preview[0].id))
            requested.add(preview[0].id);
          if (!hydrate.has(choice.item.id)) requested.add(choice.item.id);
          preview.splice(preview.indexOf(choice.item), 1);
        }
        const rows = await load(tx, [...requested], state.fallback);
        for (const [id, row] of rows) hydrate.set(id, row);
        if (rows.size < requested.size) {
          const removed = new Set([...requested].filter((id) => !rows.has(id)));
          state.items = state.items.filter((x) => !removed.has(x.id));
          continue;
        }
      }
      const row = hydrate.get(item.id)!;
      const value = format(row, state.fallback);
      if (promoted) {
        if (
          row.campaign_id !== item.campaignId ||
          !(await promote(tx, item, market, value, user))
        ) {
          item.total = item.natural;
          item.campaignId = null;
          continue;
        }
        plans[item.id] = item.campaignId;
      }
      record(state.history, item, promoted);
      items.push(value);
      state.items.splice(state.items.indexOf(item), 1);
    }
    let nextCursor = null;
    if (state.items.length || state.next) {
      const [next] =
        await tx`insert into trip.snapshots(audience,items,created_at)
    values(${audience},${JSON.stringify(state)}::text::jsonb,${state.started}) returning id`;
      nextCursor = next.id;
    }
    const page = S.Feed.parse({ items, nextCursor });
    if (q.cursor)
      await tx`update trip.snapshots set items=${JSON.stringify({ page, plans, fallback: state.fallback })}::text::jsonb where id=${uuidParam(q.cursor)}`;
    return page;
  });
  async function load(tx: postgres.Sql, ids: string[], outside: boolean) {
    const rows = await catalog(tx, {
      ...q,
      regionId: undefined,
      mode: outside ? "city" : q.mode,
      lat: market.point?.lat,
      lng: market.point?.lng,
      user,
      feedIds: ids,
      feedCity: market.selected?.cityId,
      feedRegions: market.visible,
    });
    return new Map(rows.map((row) => [row.id, row]));
  }
  function format(
    row: Awaited<ReturnType<typeof catalog>>[number],
    outside: boolean,
  ) {
    const region = market.visible.get(row.region_id);
    const foreign =
      !market.selected || region?.countryId !== market.selected.countryId;
    const remote = foreign || region?.cityId !== market.selected?.cityId;
    return {
      ...card(row),
      ...(outside ? { outsideNearby: true } : {}),
      ...(remote || outside
        ? {
            locationLabel: foreign
              ? [row.country, row.city].join(" · ")
              : row.city,
          }
        : {}),
    };
  }
}
