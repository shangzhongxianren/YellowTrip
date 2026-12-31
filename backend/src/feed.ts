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
import {
  launchPlacement,
  bannerPlacement,
  readNavigation,
} from "./navigation.ts";
import { regionList } from "./places.ts";
import { actor } from "./auth.ts";
import { withDatabase, uuidParam } from "./database.ts";
import { catalog, card, detail } from "./catalog.ts";
import { score } from "./rank.ts";
import { feedScope } from "./feedScope.ts";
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
feed.get(route("/api/v1/map/shops"), async (c) => {
  const q = query(c, S.MapQuery);
  const user = await userId(c);
  c.header("Cache-Control", "private, no-store");
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const [region] =
        await sql`select city_id from trip.regions where id=${q.regionId}`;
      if (!region) throw invalid();
      const point = q.lat
        ? sql`gis.st_setsrid(gis.st_makepoint(${Number(q.lng)}::float8,${Number(q.lat)}::float8),4326)::gis.geography`
        : sql`null::gis.geography`;
      // A venue can appear in many posts. Use the latest visible geotag in range.
      const rows = await sql`
  with pins as (
   select distinct on (s.id) s.id,s.name,s.category,s.address,a.lat,a.lng,a.id post,
    round(gis.st_distance(a.point,${point}))::int "distanceM"
   from trip.articles a join trip.shops s on s.id=a.shop_id and s.active
   join trip.regions r on r.id=a.region_id
   left join trip.profiles p on p.id=a.author_id
   left join trip.placements pl on pl.post_id=a.id
   where a.published_at<=now() and coalesce(p.enabled,true) and a.point is not null
   ${feedScope(sql, user, region.city_id)}
   ${q.lat ? sql`and gis.st_dwithin(a.point,${point},20000)` : sql`and r.city_id=${region.city_id}`}
   order by s.id,a.published_at desc,a.id
  ), nearest as (select * from pins order by "distanceM",id limit 60)
  select n.*,coalesce(d.design->>'hours','') hours,d.design->>'cover' cover,d.design->>'coverTone' "coverTone",
   (select jsonb_agg(img->>'value') from jsonb_array_elements(a.blocks) img where img->>'type'='image') photos,
   stats.rating,stats.reviews
  from nearest n join trip.articles a on a.id=n.post
  left join trip.storefronts d on d.shop_id=n.id
  cross join lateral (select round(avg(m.score),1)::float8 rating,count(*)::int reviews
   from trip.item_comments m join trip.profiles u on u.id=m.user_id and u.enabled
   where m.shop_id=n.id and m.section_id='') stats
  order by n."distanceM",stats.rating desc nulls last,n.id`;
      return S.MapPage.parse({
        browserKey: c.env.PUBLIC_GOOGLE_MAPS_JS_KEY || undefined,
        items: rows.map((row) => ({
          ...row,
          images: [...new Set([row.cover, ...(row.photos ?? [])])]
            .filter(
              (url) => typeof url === "string" && url.startsWith("https://"),
            )
            .slice(0, 3),
        })),
      });
    }),
  );
});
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
feed.get(route("/api/v1/home/home-banner"), async (c) =>
  c.json(
    await withDatabase(dbUrl(c), (sql) => bannerPlacement(sql, "home", true)),
  ),
);
feed.get(route("/api/v1/home/mine-ad"), async (c) =>
  c.json(
    await withDatabase(dbUrl(c), (sql) => bannerPlacement(sql, "mine", true)),
  ),
);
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
        layout: x.layout,
        iconStyle: x.iconStyle,
        serviceCategory: x.category,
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
feed.get(route("/api/v1/guides"), async (c) => {
  const q = query(c, S.GuideQuery),
    user = await userId(c);
  const offset = Number(q.cursor ?? 0),
    limit = Number(q.limit ?? 12);
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(offset + limit)
  )
    throw invalid();
  // Filter in the catalog before pagination. Localized visibility can remove rows.
  const rows = await withDatabase(dbUrl(c), async (sql) => {
    const city = q.regionId
      ? (await sql`select city_id from trip.regions where id=${q.regionId}`)[0]
          ?.city_id
      : undefined;
    return catalog(sql, {
      ...q,
      user,
      guides: true,
      feedCity: city,
      window: q.locale ? undefined : { offset, limit: limit + 1 },
    });
  });
  const results = q.locale ? rows.slice(offset) : rows;
  return c.json(
    S.GuidePage.parse({
      items: results.slice(0, limit).map((row) => ({
        post: card(row),
        merchant: {
          id: row.shopId,
          name: row.shop,
          address: row.address || row.place || row.region,
          rating: row.rating,
        },
      })),
      nextCursor: results.length > limit ? String(offset + limit) : null,
    }),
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
