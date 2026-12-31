import { feedScope } from "./feedScope.ts";
import { uuidParam } from "./database.ts";
import { variants } from "./languages.ts";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { score, type Feature } from "./rank.ts";
import { regionList } from "./places.ts";
import { ApiFailure } from "./http.ts";
export type Row = Feature & {
  official: boolean;
  topics: string[];
  avatar_url: string | null;
  channelId: string | null;
  categoryId: string | null;
  recommended: boolean;
  authorRating: number | null;
  rating: number | null;
  country: string;
  author_id: string | null;
  author: string;
  title: string;
  place: string;
  maps: string;
  video: boolean;
  blocks: S.ArticleDraft["blocks"];
  lat: number | null;
  lng: number | null;
  updated_at: Date;
  region: string;
  city: string;
  region_id: string;
  category: string | null;
  address: string | null;
  shop: string | null;
  likes: number;
  saves: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  following: boolean;
  campaign_id: string | null;
  campaign_mode: string | null;
};
type Options = {
  locale?: string;
  user?: string;
  lat?: string;
  lng?: string;
  regionId?: string;
  mode?: string;
  categoryId?: string;
  channelId?: string;
  q?: string;
  detailId?: string;
  admin?: boolean;
  saved?: boolean;
  shop?: string;
  guides?: boolean;
  person?: string;
  feedIds?: string[];
  feedCity?: string;
  surface?: "video";
  feedRegions?: import("./candidates.ts").Market["visible"];
  window?: { limit: number; offset: number };
  activity?: "likes" | "posts" | "comments";
};
export async function catalog(sql: postgres.Sql, q: Options) {
  const user = q.user ?? null;
  const point =
    q.lat && q.lng
      ? sql`gis.st_setsrid(gis.st_makepoint(${Number(q.lng)}::float8,${Number(q.lat)}::float8),4326)::gis.geography`
      : sql`null::gis.geography`;
  const channel = q.mode === "channel" || q.detailId ? q.channelId : undefined;
  const placement = channel
    ? sql`pl.channel_id=${channel}`
    : sql`coalesce(pl.recommended,true)`;
  // Rank the requested article first. Its channel restriction must never
  // fall through to the same-city recommendations.
  const visibility = q.detailId
    ? sql`and (
    (a.id=${q.detailId} and ${placement}) or
    (a.id<>${q.detailId} and coalesce(pl.recommended,true) and a.region_id in (
      select r.id from trip.regions r join trip.regions origin on origin.city_id=r.city_id
      join trip.articles requested on requested.region_id=origin.id
      where requested.id=${q.detailId} and requested.published_at<=now()
    ))
  )`
    : sql`and ${placement}`;
  const topic = q.q
    ?.match(/^[#＃](.*)$/u)?.[1]
    .trim()
    .toLowerCase();
  const locales = q.locale ? variants(q.locale) : [];
  const rows = await sql<(Row & { localized?: S.LocalizedText })[]>`
 with history as (
 select coalesce(s.category,'其他') category,
 sum(coalesce((i.viewed_at>now()-interval '30 days')::int,0)+
  case when i.liked and i.liked_at>now()-interval '30 days' then 3 else 0 end+
  case when i.saved and i.saved_at>now()-interval '30 days' then 5 else 0 end) points
 from trip.interactions i join trip.articles p on p.id=i.post_id left join trip.shops s on s.id=p.shop_id
 where i.user_id=${q.feedIds ? null : user} and (i.viewed_at>now()-interval '30 days' or (i.liked and i.liked_at>now()-interval '30 days') or (i.saved and i.saved_at>now()-interval '30 days')) group by 1)
 select a.*,${q.admin ? sql`(select publish_pending from trip.articles where id=a.id) "publishPending",` : sql``}array_to_json(coalesce(pl.topics,'{}'::text[])) topics,ap.avatar_url,coalesce(pl.official,false) official,pl.channel_id "channelId",pl.category_id "categoryId",coalesce(pl.recommended,true) recommended,pl.author_rating::float8 "authorRating",
 ${q.detailId || q.guides ? sql`case when ${q.guides ? sql`true` : sql`a.id=${q.detailId!}`} then (select round(avg(m.score),1)::float8 from trip.item_comments m join trip.profiles u on u.id=m.user_id and u.enabled where m.shop_id=a.shop_id and m.section_id='') end` : sql`null`} rating,${q.locale ? sql`tr.content localized,` : sql``}a.shop_id "shopId",a.valid_likes "validLikes",
 to_char(a.published_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') "publishedAt",
 round(gis.st_distance(a.point,${point}))::int "distanceM",
 (coalesce(h.points,0)+5)::float8/(coalesce((select sum(points) from history),0)+10)::float8 interest,
 coalesce(i.liked,false) liked,coalesce(i.saved,false) saved, (f.user_id is not null or ef.user_id is not null) following
 from ${q.feedIds ? sql`trip.feed_cards` : sql`trip.catalog`} a left join trip.profiles ap on ap.id=a.author_id left join trip.editorial_followers ef on a.author_id is null and ef.user_id=${user} left join trip.placements pl on pl.post_id=a.id left join trip.interactions i on i.post_id=a.id and i.user_id=${user}
 left join trip.follows f on f.author_id=a.author_id and f.user_id=${user}
 ${
   q.locale
     ? sql`left join lateral (
   select t.content from trip.article_translations t join trip.languages l on l.code=t.code and l.enabled
   join trip.articles original on original.id=t.post_id and original.text_version=t.version
   where t.post_id=a.id and t.content is not null and t.code in ${sql(locales)}
   order by array_position(string_to_array(${locales.join(",")},','),t.code) limit 1
 ) tr on true`
     : sql``
 }
 left join history h on h.category=coalesce(a.category,'其他')
 where true
 ${q.feedIds ? sql`and a.id in ${sql(q.feedIds)} ${feedScope(sql, q.user, q.feedCity, channel)} ${q.surface === "video" ? sql`and a.video` : sql``}` : sql``}
 ${q.admin ? sql`` : sql`and a.published_at<=now()`}
 ${q.regionId && q.mode !== "nearby" && q.mode !== "following" ? sql`and a.region_id in (select id from trip.regions where city_id=(select city_id from trip.regions where id=${q.regionId}))` : sql``}
 ${q.mode === "nearby" ? sql`and gis.st_dwithin(a.point,${point},20000)` : sql``}
 ${q.mode === "following" ? sql`and (f.user_id is not null or ef.user_id is not null)` : sql``}
 ${q.guides ? sql`and a.category='导游' and a.active and a.shop_id is not null ${feedScope(sql, q.user, q.feedCity)}` : sql``}
 ${q.shop ? sql`and a.shop_id=${q.shop}` : sql``}
 ${q.person ? (q.activity === "likes" ? sql`and exists(select 1 from trip.interactions l where l.user_id=${uuidParam(q.person)} and l.post_id=a.id and l.liked)` : q.activity === "comments" ? sql`and exists(select 1 from trip.comments cm where cm.user_id=${uuidParam(q.person)} and cm.post_id=a.id)` : q.person === "editorial" ? sql`and a.author_id is null` : sql`and a.author_id=${uuidParam(q.person)}`) : sql``}
 ${q.saved ? sql`and i.saved` : sql``}
 ${q.admin ? sql`` : visibility}
 ${q.categoryId ? sql`and exists(select 1 from trip.shortcuts sc where sc.id=${q.categoryId} and sc.channel_id is null and (pl.category_id=sc.id or (pl.category_id is null and sc.category=a.category)))` : sql``}
 ${topic !== undefined ? sql`and pl.topics @> array[${topic}]::text[]` : q.q ? sql`and strpos(lower(concat_ws(' ',a.title,a.place,a.shop,array_to_string(pl.topics,' '),a.blocks::text${q.locale ? sql`,tr.content::text` : sql``})),lower(${q.q}))>0` : sql``}
 ${q.guides ? sql`order by a.published_at desc,a.id` : q.activity === "likes" ? sql`order by (select liked_at from trip.interactions l where l.post_id=a.id and l.user_id=${uuidParam(q.person!)}) desc,a.id` : q.person ? sql`order by a.published_at desc,a.id` : q.detailId ? sql`order by (a.id=${q.detailId}) desc,a.valid_likes desc,a.created_at desc,a.id limit 25` : sql`order by a.created_at,a.id`} ${q.window ? sql`limit ${q.window.limit} offset ${q.window.offset}` : sql``}`;
  if ((!q.locale && !q.feedRegions) || !rows.length) return rows;
  const visible =
    q.feedRegions ??
    new Map(
      (
        await regionList(sql, { locale: q.locale }, [
          ...new Set(rows.map((row) => row.region_id)),
        ])
      ).items.map((area) => [area.id, area]),
    );
  return rows.filter((row) => {
    const area = visible.get(row.region_id);
    if (!area) return false;
    const content = row.localized;
    if (content) {
      row.title = content.title;
      row.place = content.place || row.place;
      let index = 0;
      row.blocks = row.blocks.map((b) =>
        b.type === "text"
          ? { ...b, value: content.texts[index++] ?? b.value }
          : b,
      );
    }
    row.region = area.name;
    row.city = area.city ?? row.city;
    row.country = area.country ?? row.country;
    return true;
  });
}
export function adminRow(a: Row) {
  const ranked = score(a, "global");
  return S.ArticleRow.parse({
    ...a,
    authorAvatarUrl: a.avatar_url,
    regionId: a.region_id,
    googleMapsUrl: a.maps,
    publish: !!a.publishedAt,
    score: a.publishedAt ? ranked.total / 10000 : 0,
    scoreParts: a.publishedAt ? ranked.parts : undefined,
    updatedAt: a.updated_at.toISOString(),
  });
}
function media(a: Row) {
  const fallback = "https://yellow-trip-admin-dev.pages.dev/yellow-trip.svg";
  const image = (b: S.ArticleDraft["blocks"][number], id: string) => ({
    id,
    kind: "image" as const,
    url: b.value,
    width: b.width ?? 800,
    height: b.height ?? 800,
  });
  const poster = (b: S.ArticleDraft["blocks"][number]) =>
    image(
      {
        ...b,
        value:
          b.posterUrl ??
          (b.value === "https://media-dev.mewpupu.com/sample.mp4"
            ? "https://yellow-trip-admin-dev.pages.dev/sample.v1.poster.jpg"
            : b.value.replace(/\.(mp4|m3u8)$/i, ".v1.poster.jpg")),
      },
      "cover",
    );
  const clip = a.video && a.blocks.find((b) => b.type === "video");
  const cover = clip
    ? poster(clip)
    : image(
        a.blocks.find((b) => b.type === "image") ?? {
          type: "image",
          value: fallback,
        },
        "cover",
      );
  return {
    cover,
    items: a.blocks
      .filter((b) => b.type !== "text")
      .map((b, i) =>
        b.type === "image"
          ? image(b, "m" + i)
          : {
              ...image(b, "m" + i),
              kind: "video",
              durationMs: b.durationMs,
              poster: poster(b),
            },
      ),
  };
}
export function card(a: Row) {
  const clip = a.video && a.blocks.find((block) => block.type === "video");
  const firstText = a.blocks.findIndex((b) => b.type === "text");
  const intro =
    firstText < 0
      ? ""
      : a.blocks[firstText].value.slice(0, 512).replace(/[\uD800-\uDBFF]$/, "");
  return S.PostCard.parse({
    video: a.video,
    preview: {
      intro,
      ...(clip ? { videoUrl: clip.value, durationMs: clip.durationMs } : {}),
      mediaCount:
        firstText > 0
          ? firstText
          : a.blocks.filter((b) => b.type !== "text").length,
    },
    id: a.id,
    title: a.title,
    topics: a.topics,
    channelId: a.recommended ? undefined : a.channelId,
    author: {
      id: a.author_id ?? "editorial",
      nickname: a.author,
      avatarUrl: a.avatar_url,
      cityName: a.official ? null : a.city,
      badge: a.official ? "官方" : null,
    },
    cover: media(a).cover,
    placeName: a.place || a.shop || a.region,
    distanceM: a.distanceM,
    likeCount: a.likes,
    viewer: { liked: a.liked },
  });
}
export function detail(a: Row, viewId?: string, related: S.Card[] = []) {
  if (!a) throw new ApiFailure(404, "NOT_FOUND");
  const c = card(a);
  return S.PostDetail.parse({
    ...c,
    viewId,
    regionId: a.region_id,
    related,
    googleMapsUrl:
      a.maps ||
      "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(
          a.lat !== null && a.lng !== null
            ? a.lat + "," + a.lng
            : [a.country, a.city, a.shop, a.address || a.place || a.region]
                .filter(Boolean)
                .join(" "),
        ),
    media: media(a).items,
    blocks: a.blocks,
    body: a.blocks
      .filter((b) => b.type === "text")
      .map((b) => b.value)
      .join("\n\n"),
    publishedAt: a.publishedAt,
    publishRegion: a.city + " · " + a.region,
    authorRating: a.authorRating,
    merchant: a.shop
      ? {
          id: a.shopId,
          name: a.shop,
          image: c.cover,
          category: a.category,
          address: a.address || a.place || a.region,
          rating: a.rating,
          pricePerPerson: null,
          distanceM: a.distanceM,
        }
      : null,
    shareUrl:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(a.city + " " + a.place),
    saveCount: a.saves,
    commentCount: a.comments,
    viewer: {
      ...c.viewer,
      saved: a.saved,
      isFollowing: a.following,
      isBlocked: false,
      canComment: true,
    },
  });
}
