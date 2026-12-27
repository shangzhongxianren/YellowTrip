import { feedScope } from "./feedScope.ts";
import type postgres from "postgres";
import type { Query, Regions } from "@yellow-trip/contract/schemas";
import { score, organic, type Area, type Feature, type Entry } from "./rank.ts";
import { regionList } from "./places.ts";

type Region = ReturnType<typeof Regions.parse>["items"][number];
export type Market = {
  visible: Map<string, Region>;
  selected?: Region;
  point?: { lat: string; lng: string };
};

export async function marketFor(sql: postgres.Sql, q: Query): Promise<Market> {
  const regions = await regionList(sql, {
    locale: q.locale,
    lat: q.lat,
    lng: q.lng,
  });
  const visible = new Map(regions.items.map((r) => [r.id, r]));
  const selected = visible.get(
    (q.mode === "nearby"
      ? regions.locatedId
      : (q.regionId ?? regions.locatedId)) ?? "",
  );
  // Selecting another city must never claim the user is physically there.
  const point =
    q.lat &&
    q.lng &&
    (q.mode === "nearby" ||
      !q.regionId ||
      selected?.cityId === visible.get(regions.locatedId ?? "")?.cityId)
      ? { lat: q.lat, lng: q.lng }
      : undefined;
  return { visible, selected, point };
}

type Candidate = Feature & { region_id: string; campaign_id: string | null };

// No titles, rich text, translations, images, public counters or per-post network calls.
export async function candidates(
  sql: postgres.Sql,
  q: Query,
  market: Market,
  user?: string,
) {
  const { visible, selected, point } = market;
  if (!visible.size) return [];
  const follow = q.mode === "following",
    near = q.mode === "nearby";
  const location = point
    ? sql`gis.st_setsrid(gis.st_makepoint(${Number(point.lng)}::float8,${Number(point.lat)}::float8),4326)::gis.geography`
    : sql`null::gis.geography`;
  const rows = await sql<Candidate[]>`
 /* feed_v2_candidates */
 with history as materialized (
 select coalesce(s.category,'其他') category,
 sum(coalesce((i.viewed_at>now()-interval '30 days')::int,0)+
 case when i.liked and i.liked_at>now()-interval '30 days' then 3 else 0 end+
 case when i.saved and i.saved_at>now()-interval '30 days' then 5 else 0 end) points
 from trip.interactions i join trip.articles p on p.id=i.post_id left join trip.shops s on s.id=p.shop_id
 where i.user_id=${follow ? null : (user ?? null)} and (i.viewed_at>now()-interval '30 days' or (i.liked and i.liked_at>now()-interval '30 days') or (i.saved and i.saved_at>now()-interval '30 days')) group by 1)
 select a.id,a.shop_id "shopId",a.region_id,a.weight,
 to_char(a.published_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') "publishedAt",
 ${
   follow
     ? sql`null campaign_id,null tier,0 views,0 "validLikes",0 interest,null "distanceM"`
     : sql`
 ca.id campaign_id,ca.tier,
 coalesce(case when m.valid_until>now() then m.views else live.views end,0) views,
 coalesce(case when m.valid_until>now() then m.valid_likes else live.valid_likes end,0) "validLikes",
 (coalesce(h.points,0)+5)::float8/(coalesce((select sum(points) from history),0)+10)::float8 interest,
 ${point ? sql`case when ${near} or r.city_id=${selected?.cityId ?? null} then gis.st_distance(a.point,${location}) end` : sql`null`} "distanceM"`
 }
 from trip.articles a
 join trip.regions r on r.id=a.region_id
 left join trip.shops s on s.id=a.shop_id
 left join trip.profiles p on p.id=a.author_id
 left join trip.placements pl on pl.post_id=a.id
 ${
   follow
     ? sql``
     : sql`
 left join history h on h.category=coalesce(s.category,'其他')
 left join trip.feed_metrics m on m.post_id=a.id
 left join lateral (select x.* from trip.live_metrics(a.id) x where m.valid_until<=now() limit 1) live on true
 left join trip.campaigns ca on ca.post_id=a.id and ca.shop_id=a.shop_id and ca.status='active'
 and ${q.surface !== "video"} and ca.target_city=${selected?.cityId ?? null} and ca.remaining>0 and ca.expires_at>now() and ca.locked_minor>=ca.unit_minor
 and (ca.mode<>'time' or ca.last_tick+ca.remaining*interval '1 minute'>now())
 ${user ? sql`` : sql`and ca.mode='time'`}`
 }
 where a.published_at<=now() ${q.surface === "video" ? sql`and a.video` : sql``} and coalesce(p.enabled,true) and coalesce(s.active,true)
 ${feedScope(sql, user, selected?.cityId, q.channelId)}
 ${near ? sql`and gis.st_dwithin(a.point,${location},20000)` : sql``}
 ${q.channelId ? sql`and pl.channel_id=${q.channelId}` : sql`and coalesce(pl.recommended,true)`}
 ${q.categoryId ? sql`and exists(select 1 from trip.shortcuts sc where sc.id=${q.categoryId} and sc.channel_id is null and (pl.category_id=sc.id or (pl.category_id is null and sc.category=s.category)))` : sql``}
 ${follow ? sql`and ((a.author_id is null and exists(select 1 from trip.editorial_followers where user_id=${user!})) or exists(select 1 from trip.follows where user_id=${user!} and author_id=a.author_id))` : sql``}`;
  const result: Entry[] = [];
  const now = Date.now();
  for (const row of rows) {
    const place = visible.get(row.region_id);
    if (!place) continue;
    const area: Area = follow
      ? "global"
      : near
        ? "city"
        : !selected
          ? "global"
          : place.cityId === selected.cityId
            ? "city"
            : place.countryId === selected.countryId
              ? "country"
              : "foreign";
    const ranked = score(row, area, now);
    result.push({
      id: row.id,
      shopId: row.shopId,
      publishedAt: row.publishedAt!,
      campaignId: row.campaign_id,
      natural: follow ? 0 : ranked.natural,
      total: follow ? 0 : ranked.total,
      area,
      distance: ranked.parts.distance,
      quality: ranked.parts.quality,
    });
  }
  return result.sort(organic);
}
