import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, route, type Bindings } from "./http.ts";
import { withDatabase } from "./database.ts";

export const navigation = new Hono<{ Bindings: Bindings }>();
const path = route("/api/v1/admin/navigation");
const conflict = () => new ApiFailure(409, "NAV_CONFLICT");
function handle(error: unknown): never {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    ["23503", "23505", "23514"].includes(String(error.code))
  )
    throw conflict();
  throw error;
}
export async function launchPlacement(sql: postgres.Sql, publicOnly: boolean) {
  const [ad] =
    await sql`select a.enabled,a.media_url "mediaUrl",a.shop_id "shopId",a.seconds,
 case when m.duration_ms is null then 'image' else 'video' end kind
 from trip.launch_ad a join trip.shops s on s.id=a.shop_id join trip.media m on m.url=a.media_url
 where ${publicOnly ? sql`a.enabled and s.active` : sql`true`}`;
  return S.LaunchPlacement.parse({ ad: ad ?? null });
}
const adPath = route("/api/v1/admin/launch-ad");
navigation.get(adPath, async (c) =>
  c.json(await withDatabase(dbUrl(c), (sql) => launchPlacement(sql, false))),
);
navigation.put(adPath, async (c) => {
  const ad = await body(c, S.LaunchAd);
  await withDatabase(dbUrl(c), async (sql) => {
    const rows =
      await sql`insert into trip.launch_ad(enabled,media_url,shop_id,seconds)
 select ${ad.enabled},m.url,s.id,${ad.seconds} from trip.media m cross join trip.shops s
 where m.url=${ad.mediaUrl} and m.shop_id is null and (m.duration_ms is not null)=${ad.kind === "video"}
 and (not ${ad.enabled} or m.url not like '%.m3u8' or exists(select 1 from trip.video_jobs j where j.url=m.url and j.status='ready')) and s.id=${ad.shopId} and (s.active or not ${ad.enabled})
 on conflict(slot) do update set enabled=excluded.enabled,media_url=excluded.media_url,shop_id=excluded.shop_id,seconds=excluded.seconds
 returning slot`;
    if (!rows.length) throw new ApiFailure(400, "INVALID_INPUT");
  });
  return c.json({ ad });
});
export async function minePlacement(sql: postgres.Sql, publicOnly: boolean) {
  const [ad] =
    await sql`select a.enabled,a.media_url "mediaUrl",a.shop_id "shopId"
    from trip.mine_ad a join trip.shops s on s.id=a.shop_id
    join trip.media m on m.url=a.media_url
    where m.duration_ms is null and m.shop_id is null
    and (not ${publicOnly} or (a.enabled and s.active))`;
  return S.MinePlacement.parse({ ad: ad ?? null });
}
const minePath = route("/api/v1/admin/mine-ad");
navigation.get(minePath, async (c) =>
  c.json(await withDatabase(dbUrl(c), (sql) => minePlacement(sql, false))),
);
navigation.put(minePath, async (c) => {
  const ad = await body(c, S.MineAd);
  await withDatabase(dbUrl(c), async (sql) => {
    const rows = await sql`insert into trip.mine_ad(enabled,media_url,shop_id)
      select ${ad.enabled},m.url,s.id from trip.media m cross join trip.shops s
      where m.url=${ad.mediaUrl} and m.shop_id is null and m.duration_ms is null
      and s.id=${ad.shopId} and (s.active or not ${ad.enabled})
      on conflict(slot) do update set enabled=excluded.enabled,media_url=excluded.media_url,shop_id=excluded.shop_id
      returning slot`;
    if (!rows.length) throw new ApiFailure(400, "INVALID_INPUT");
  });
  return c.json({ ad });
});
export async function readNavigation(sql: postgres.Sql) {
  const [{ channels, shortcuts }] = await sql`select
 coalesce((select jsonb_agg(c order by position,title,id) from (select id,title,position from trip.channels) c),'[]') channels,
 coalesce((select jsonb_agg(s order by page,position) from (select id,title,page,position,icon_key "iconKey",icon_url "iconUrl",category,channel_id "channelId" from trip.shortcuts) s),'[]') shortcuts`;
  return S.Navigation.parse({ channels, shortcuts });
}
navigation.get(path, async (c) =>
  c.json(await withDatabase(dbUrl(c), readNavigation)),
);
navigation.put(path, async (c) => {
  const item = await body(c, S.NavigationItem);
  const { id, title, position } = item;
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (item.kind === "channel") {
        await tx`insert into trip.channels(id,title,position) values(${id},${title},${position}) on conflict(id) do update set title=excluded.title,position=excluded.position`;
        return;
      }
      if (
        item.iconUrl &&
        !(
          await tx`select url from trip.media where url=${item.iconUrl} and duration_ms is null`
        ).length
      )
        throw conflict();
      await tx`insert into trip.shortcuts(id,title,page,position,icon_key,icon_url,category,channel_id)
 values(${id},${title},${item.page},${position},${item.iconKey},${item.iconUrl},${item.category},${item.channelId})
 on conflict(id) do update set title=excluded.title,page=excluded.page,position=excluded.position,icon_key=excluded.icon_key,icon_url=excluded.icon_url,category=excluded.category,channel_id=excluded.channel_id`;
      if (
        item.channelId &&
        (
          await tx`select post_id from trip.placements where category_id=${id} limit 1`
        ).length
      )
        throw conflict();
    }),
  ).catch(handle);
  return c.json({ ok: true });
});
navigation.delete(path, async (c) => {
  const result = S.NavigationKey.safeParse(c.req.query());
  if (!result.success) throw new ApiFailure(400, "INVALID_INPUT");
  const { kind, id } = result.data;
  await withDatabase(dbUrl(c), async (sql) => {
    const rows =
      await sql`delete from trip.${sql(kind === "channel" ? "channels" : "shortcuts")} where id=${id} returning id`;
    if (!rows.length) throw new ApiFailure(404, "NOT_FOUND");
  }).catch(handle);
  return c.json({ ok: true });
});
