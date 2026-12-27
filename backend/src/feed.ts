import { Hono } from "hono";
import * as S from "@yellow-trip/contract/schemas";
import {
  ApiFailure,
  body,
  dbUrl,
  route,
  type Bindings,
  type Ctx,
} from "./http.ts";
import { launchPlacement, readNavigation } from "./navigation.ts";
import { regionList } from "./places.ts";
import { actor } from "./auth.ts";
import { withDatabase, uuidParam } from "./database.ts";
import { catalog, card, detail } from "./catalog.ts";
import { pick, score, type Entry, type History } from "./rank.ts";
export const feed = new Hono<{ Bindings: Bindings }>();
export const userId = async (c: Ctx) =>
  c.req.header("Authorization") ? (await actor(c)).userId : undefined;
const invalid = () => new ApiFailure(400, "FILTER");
function query<T>(c: Ctx, schema: { parse: (x: unknown) => T }) {
  try {
    return schema.parse(c.req.query());
  } catch {
    throw invalid();
  }
}
// Cache only public dictionaries. Coordinates and viewer data never enter this map.
type RegionPage = Awaited<ReturnType<typeof regionList>>;
const publicRegions = new WeakMap<
  Bindings,
  Map<string, { expires: number; page: RegionPage }>
>();
export function clearRegions(env: Bindings) {
  publicRegions.delete(env);
}
feed.get(route("/api/v1/regions"), async (c) => {
  const q = query(c, S.Coordinates);
  const connection = dbUrl(c);
  const key = q.locale ?? "";
  const cache =
    publicRegions.get(c.env) ??
    new Map<string, { expires: number; page: RegionPage }>();
  if (!q.lat) {
    publicRegions.set(c.env, cache);
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return c.json(hit.page);
  }
  const page = await withDatabase(connection, (sql) =>
    regionList(sql, q, undefined, true),
  );
  if (!q.lat && page.items.length <= 2000) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 30000, page });
  }
  return c.json(page);
});
feed.get(route("/api/v1/home/launch-ad"), async (c) =>
  c.json(await withDatabase(dbUrl(c), (sql) => launchPlacement(sql, true))),
);
feed.get(route("/api/v1/home/config"), async (c) => {
  const { regionId, locale } = query(c, S.HomeQuery);
  const { channels, shortcuts } = await withDatabase(dbUrl(c), async (sql) => {
    if (!(await regionList(sql, { locale }, regionId)).items.length)
      return { channels: [], shortcuts: [] };
    return readNavigation(sql);
  });
  return c.json(
    S.HomeConfig.parse({
      regionId,
      searchHint: "搜索文章、#话题、地点或商户",
      version: 2,
      channels,
      shortcuts: shortcuts.map((x) => ({
        id: x.id,
        label: x.title,
        page: x.page,
        iconKey: x.iconKey,
        iconUrl: x.iconUrl,
        target: x.channelId
          ? { kind: "channel", targetId: x.channelId }
          : { kind: "category", targetId: x.id },
      })),
    }),
  );
});
type Snapshot = {
  items: Entry[];
  history: History;
  page?: ReturnType<typeof S.Feed.parse>;
};
feed.get(route("/api/v1/feed"), async (c) => {
  const q = query(c, S.FeedQuery),
    user = q.mode === "following" ? (await actor(c)).userId : await userId(c);
  const audience = JSON.stringify([
    user ?? "guest",
    q.regionId,
    q.locale,
    q.mode,
    q.categoryId,
    q.channelId,
    ...[q.lat, q.lng].map((x) => (x ? Number(x).toFixed(2) : null)),
    q.limit,
  ]);
  const page = await withDatabase(dbUrl(c), async (sql) => {
    // Scheduled settlement runs every minute. Do not serialize the read path on cleanup.
    const rows = await catalog(sql, { ...q, user });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const now = Date.now();
    const initial: Snapshot = {
      items: rows.map((r) => {
        const plain = q.mode === "following";
        const values = score(
          {
            ...r,
            tier: r.campaign_mode === "impression" && !user ? null : r.tier,
          },
          q.mode === "nearby",
          now,
        );
        return {
          id: r.id,
          shopId: r.shopId,
          publishedAt: r.publishedAt!,
          campaignId: r.campaign_id,
          natural: plain ? 0 : values.natural,
          total: plain ? 0 : values.total,
        };
      }),
      history: { index: 0, last: -5, shops: {} },
    };
    // First organic pages without a continuation require no writes or locks.
    if (
      !q.cursor &&
      rows.length <= Number(q.limit ?? 20) &&
      initial.items.every((x) => x.total === x.natural)
    ) {
      const ordered = initial.items.sort(
        (a, b) =>
          b.natural - a.natural ||
          Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
          a.id.localeCompare(b.id),
      );
      return S.Feed.parse({
        items: ordered.map((x) => card(byId.get(x.id)!)),
        nextCursor: null,
      });
    }
    return sql.begin(async (tx) => {
      let state = initial;
      if (q.cursor) {
        const [record] =
          await tx`select items from trip.snapshots where id=${uuidParam(q.cursor)} and audience=${audience} and created_at>now()-interval '10 minutes' for update`;
        if (!record) throw invalid();
        state = record.items;
        if (state.page)
          return {
            ...state.page,
            items: state.page.items.filter((x) => byId.has(x.id)),
          };
      }
      const list = state.items.filter((x) => byId.has(x.id)),
        history = state.history;
      const items: S.Card[] = [];
      while (list.length && items.length < Number(q.limit ?? 20)) {
        const { item, promoted } = pick(list, history);
        const row = byId.get(item.id)!;
        const value = card(row);
        if (promoted) {
          if (
            row.campaign_id !== item.campaignId ||
            !row.tier ||
            score(row, q.mode === "nearby").total ===
              score(row, q.mode === "nearby").natural
          ) {
            item.total = item.natural;
            continue;
          }
          const [plan] =
            await tx`select * from trip.campaigns where id=${item.campaignId} and status='active' and expires_at>now() and remaining>0 for update`;
          if (!plan) {
            item.total = item.natural;
            continue;
          }
          if (plan.mode === "impression") {
            if (!user) {
              item.total = item.natural;
              continue;
            }
            const [reservation] =
              await tx`insert into trip.impressions(campaign_id,post_id,user_id,local_day)
 select ${plan.id},${item.id},${user},(now() at time zone ${row.country === "日本" ? "Asia/Tokyo" : "Asia/Shanghai"})::date
 where (select count(*) from trip.impressions where campaign_id=${plan.id} and confirmed_at is null)<${plan.remaining}
 on conflict do nothing returning id`;
            if (!reservation) {
              item.total = item.natural;
              continue;
            }
            value.impressionId = reservation.id;
          }
          history.last = history.index;
          history.shops[item.shopId!] = history.index;
          value.promoted = true;
        }
        history.index++;
        items.push(value);
        list.splice(list.indexOf(item), 1);
      }
      let nextCursor = null;
      if (list.length) {
        const [next] =
          await tx`insert into trip.snapshots(audience,items) values(${audience},${JSON.stringify({ items: list, history })}::text::jsonb) returning id`;
        nextCursor = next.id;
      }
      const result = S.Feed.parse({ items, nextCursor });
      if (q.cursor)
        await tx`update trip.snapshots set items=${JSON.stringify({ page: result })}::text::jsonb where id=${uuidParam(q.cursor)}`;
      return result;
    });
  });
  return c.json(page);
});
feed.get(route("/api/v1/search"), async (c) => {
  const q = query(c, S.SearchQuery),
    user = await userId(c);
  const start = Number(q.cursor ?? 0),
    limit = Number(q.limit ?? 20),
    end = start + limit;
  if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(end))
    throw invalid();
  // Localized rows are filtered for regional visibility after SQL. Preserve that ordering.
  const rows = await withDatabase(dbUrl(c), (sql) =>
    catalog(sql, {
      ...q,
      user,
      window: q.locale ? undefined : { offset: start, limit: limit + 1 },
    }),
  );
  const results = q.locale ? rows.slice(start) : rows;
  return c.json(
    S.Search.parse({
      items: results
        .slice(0, limit)
        .map((x) => ({ kind: "post", post: card(x) })),
      nextCursor: limit < results.length ? String(end) : null,
    }),
  );
});
feed.get(route("/api/v1/posts/{postId}"), async (c) => {
  const q = query(c, S.DetailQuery),
    user = await userId(c),
    id = c.req.param("postId")!;
  const result = await withDatabase(dbUrl(c), async (sql) => {
    const [row, ...related] = await catalog(sql, { ...q, user, detailId: id });
    if (row?.id !== id) throw new ApiFailure(404, "NOT_FOUND");
    const [view] =
      await sql`insert into trip.views(post_id,user_id) values(${id},${user ?? null}) returning id`;
    return detail(
      row,
      view.id,
      related
        .sort(
          (a, b) =>
            Number(b.category === row.category) -
              Number(a.category === row.category) ||
            score(b).natural - score(a).natural,
        )
        .slice(0, 4)
        .map(card),
    );
  });
  return c.json(result);
});
feed.post(route("/api/v1/posts/{postId}/view"), async (c) => {
  const user = await userId(c),
    id = c.req.param("postId")!,
    { proof } = await body(c, S.EventProof);
  await withDatabase(
    dbUrl(c),
    async (sql) =>
      sql`with confirmed as (update trip.views set confirmed_at=now() where id=${uuidParam(proof)} and post_id=${id}
 and user_id is not distinct from ${user ?? null}::uuid and confirmed_at is null
 and created_at between now()-interval '30 minutes' and now()-interval '3 seconds' returning post_id,user_id)
 insert into trip.interactions(post_id,user_id,viewed_at) select post_id,user_id,now() from confirmed where user_id is not null
 on conflict(post_id,user_id) do update set viewed_at=now()`,
  );
  return c.json({ ok: true });
});
feed.post(route("/api/v1/posts/{postId}/impression"), async (c) => {
  const user = (await actor(c)).userId,
    id = c.req.param("postId")!,
    { proof } = await body(c, S.EventProof);
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      const [event] =
        await tx`select * from trip.impressions where id=${uuidParam(proof)} and post_id=${id} and user_id=${user}
 and created_at between now()-interval '2 minutes' and now()-interval '1 second' for update`;
      if (!event || event.confirmed_at) return;
      const [plan] =
        await tx`update trip.campaigns set remaining=remaining-1,locked_minor=locked_minor-unit_minor,
 status=case when remaining=1 then 'ended' else status end where id=${event.campaign_id} and status='active'
 and expires_at>now() and remaining>0 and mode='impression' returning *`;
      if (!plan) return;
      await tx`update trip.impressions set confirmed_at=now() where id=${event.id}`;
      await tx`update trip.shops set locked_minor=locked_minor-${plan.unit_minor} where id=${plan.shop_id}`;
      await tx`insert into trip.journal(shop_id,reference,debit,credit,amount_minor) values(${plan.shop_id},${"view:" + proof},'locked','revenue',${plan.unit_minor})`;
    }),
  );
  return c.json({ ok: true });
});
