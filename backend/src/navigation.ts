import { validBanner } from "./banner.ts";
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
type Slot = "home" | "mine";
const artwork = (slot: Slot) => S.bannerPreset(slot).mediaUrl;
export async function bannerPlacement(
  sql: postgres.Sql,
  slot: Slot,
  publicOnly: boolean,
) {
  const rows =
    await sql`select a.enabled,coalesce(a.media_url,case when a.shop_id='coffee' then ${artwork("mine")}::text else ${artwork("home")}::text end) "mediaUrl",a.shop_id "shopId",d.design->>'coverTone' "coverTone"
 from trip.banners a join trip.shops s on s.id=a.shop_id left join trip.storefronts d on d.shop_id=s.id
 where a.placement=${slot} and (not ${publicOnly} or (a.enabled and s.active)) order by a.position`;
  for (const ad of rows) if (!ad.coverTone) delete ad.coverTone;
  return S.MinePlacement.parse({
    ad: rows[0] ?? null,
    ...(slot === "home" ? { ads: rows } : {}),
  });
}
for (const [slot, url] of [
  ["mine", "/api/v1/admin/mine-ad"],
  ["home", "/api/v1/admin/home-banner"],
] as const) {
  const endpoint = route(url);
  navigation.get(endpoint, async (c) =>
    c.json(
      await withDatabase(dbUrl(c), (sql) => bannerPlacement(sql, slot, false)),
    ),
  );
  navigation.put(endpoint, async (c) => {
    const input =
      slot === "home"
        ? await body(c, S.HomeBannerInput)
        : await body(c, S.MineAd);
    const ads = "ads" in input ? input.ads : [input];
    const entries: {
      ad: S.MineBanner;
      media: string | null;
      valid: boolean;
    }[] = [];
    for (const ad of ads) {
      const preset =
        ad.mediaUrl === artwork(slot)
          ? slot
          : slot === "home" && ad.mediaUrl === artwork("mine")
            ? "mine"
            : null;
      if (preset && ad.shopId !== S.bannerPreset(preset).shopId)
        throw new ApiFailure(400, "INVALID_INPUT");
      const media = preset ? null : ad.mediaUrl;
      const valid = !media || (await validBanner(c.env, media));
      if (!valid && ad.enabled) throw new ApiFailure(400, "MEDIA");
      entries.push({ ad, media, valid });
    }
    await withDatabase(dbUrl(c), async (sql) =>
      sql.begin(async (tx) => {
        // Serialize complete replacements, including a save with no slides.
        await tx`select pg_advisory_xact_lock(792042,${slot === "home" ? 1 : 2})`;
        for (const [position, { ad, media, valid }] of entries.entries()) {
          const rows =
            await tx`insert into trip.banners(placement,position,enabled,media_url,shop_id)
 select ${slot},${position},${ad.enabled},${media},s.id from trip.shops s
 where s.id=${ad.shopId} and (s.active or not ${ad.enabled})
 and (${valid} or exists(select 1 from trip.banners b where b.placement=${slot} and b.media_url=${media}))
 and (${media}::text is null or exists(select 1 from trip.media m where m.url=${media} and m.shop_id is null and m.duration_ms is null))
 on conflict(placement,position) do update set enabled=excluded.enabled,media_url=excluded.media_url,shop_id=excluded.shop_id
 returning placement`;
          if (!rows.length) throw new ApiFailure(400, "INVALID_INPUT");
        }
        if ("ads" in input)
          await tx`delete from trip.banners where placement=${slot} and position>=${entries.length}`;
      }),
    );
    return c.json({ ad: ads[0] ?? null, ...("ads" in input ? { ads } : {}) });
  });
}
export async function readNavigation(sql: postgres.Sql) {
  const [{ channels, shortcuts }] = await sql`select
 coalesce((select jsonb_agg(c order by position,title,id) from (select id,title,position,layout,service_category "serviceCategory" from trip.channels) c),'[]') channels,
 coalesce((select jsonb_agg(s order by page,position) from (select id,title,page,position,layout,icon_style "iconStyle",icon_key "iconKey",icon_url "iconUrl",category,channel_id "channelId" from trip.shortcuts) s),'[]') shortcuts`;
  return S.Navigation.parse({ channels, shortcuts });
}
navigation.get(path, async (c) =>
  c.json(await withDatabase(dbUrl(c), readNavigation)),
);
navigation.put(path, async (c) => {
  const item = await body(c, S.NavigationItem);
  const { id, title, position, layout = "waterfall" } = item;
  if (item.serviceTabs !== undefined && layout !== "services")
    throw new ApiFailure(400, "INVALID_INPUT");
  if (
    layout === "services" &&
    (item.kind === "shortcut"
      ? !item.category || item.channelId
      : !item.serviceCategory)
  )
    throw new ApiFailure(400, "INVALID_INPUT");
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (item.serviceTabs !== undefined) {
        const category =
          item.kind === "channel" ? item.serviceCategory : item.category;
        if (!category) throw new ApiFailure(400, "INVALID_INPUT");
        if (item.serviceTabs === null)
          await tx`delete from trip.service_tabs where category=${category}`;
        else
          await tx`insert into trip.service_tabs(category,tabs) values(${category},${JSON.stringify(item.serviceTabs)}::text::jsonb) on conflict(category) do update set tabs=excluded.tabs`;
      }
      if (item.kind === "channel") {
        await tx`insert into trip.channels(id,title,position,layout,service_category) values(${id},${title},${position},${layout},${item.serviceCategory ?? null}) on conflict(id) do update set title=excluded.title,position=excluded.position,layout=excluded.layout,service_category=excluded.service_category`;
        return;
      }
      if (
        item.iconUrl &&
        !(
          await tx`select url from trip.media where url=${item.iconUrl} and duration_ms is null`
        ).length
      )
        throw conflict();
      await tx`insert into trip.shortcuts(id,title,page,position,icon_key,icon_url,category,channel_id,layout,icon_style)
 values(${id},${title},${item.page},${position},${item.iconKey},${item.iconUrl},${item.category},${item.channelId},${layout},${item.iconStyle ?? "plain"})
 on conflict(id) do update set title=excluded.title,page=excluded.page,position=excluded.position,icon_key=excluded.icon_key,icon_url=excluded.icon_url,category=excluded.category,channel_id=excluded.channel_id,layout=excluded.layout,icon_style=excluded.icon_style`;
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
