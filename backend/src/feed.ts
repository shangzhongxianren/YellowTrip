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
import { score } from "./rank.ts";
import { rankedFeed } from "./rankedFeed.ts";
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
feed.get(route("/api/v1/feed"), async (c) => {
  const q = query(c, S.FeedQuery);
  const user =
    q.mode === "following" ? (await actor(c)).userId : await userId(c);
  return c.json(
    await withDatabase(dbUrl(c), (sql) => rankedFeed(sql, q, user)),
  );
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
 and expires_at>now() and remaining>0 and locked_minor>=unit_minor and mode='impression'
 and exists(select 1 from trip.feed_cards a where a.id=${id} and a.published_at<=now() and a.campaign_id=${event.campaign_id})
 returning *`;
      if (!plan) return;
      await tx`update trip.impressions set confirmed_at=now() where id=${event.id}`;
      await tx`update trip.shops set locked_minor=locked_minor-${plan.unit_minor} where id=${plan.shop_id}`;
      await tx`insert into trip.journal(shop_id,reference,debit,credit,amount_minor) values(${plan.shop_id},${"view:" + proof},'locked','revenue',${plan.unit_minor})`;
    }),
  );
  return c.json({ ok: true });
});
