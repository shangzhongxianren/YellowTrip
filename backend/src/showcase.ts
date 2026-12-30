import { upload } from "./media.ts";
import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { actor } from "./auth.ts";
import {
  body,
  ApiFailure,
  dbUrl,
  route,
  type Bindings,
  type Ctx,
} from "./http.ts";
import { withDatabase, uuidParam } from "./database.ts";
import { catalog, card, type Row } from "./catalog.ts";
import { userId } from "./feed.ts";
import { comments, commentMedia, notifyMentions } from "./social.ts";
import { readStore, storeSnapshot } from "./storefront.ts";
import { variants } from "./languages.ts";
export const showcase = new Hono<{ Bindings: Bindings }>();
// Never cache authenticated data, proofs, comment pages or location-based requests.
const snapshots = new WeakMap<
  Bindings,
  Map<string, { expires: number; body: string }>
>();
export function clearSnapshots(env: Bindings) {
  snapshots.delete(env);
}
async function snapshot(
  c: Ctx,
  enabled: boolean,
  load: () => Promise<unknown>,
) {
  const key = c.req.url;
  if (
    !enabled ||
    key.length > 512 ||
    c.req.header("Authorization") ||
    c.req.header("Cookie")
  )
    return await load();
  const cache =
    snapshots.get(c.env) ??
    new Map<string, { expires: number; body: string }>();
  snapshots.set(c.env, cache);
  const item = cache.get(key);
  if (item && item.expires > Date.now()) return JSON.parse(item.body);
  const data = await load();
  const body = JSON.stringify(data);
  if (body.length <= 64000) {
    if (cache.size >= 24) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 10000, body });
  }
  return data;
}
const missing = () => new ApiFailure(404, "NOT_FOUND");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
function read<T extends { cursor?: string; limit?: string }>(
  c: Ctx,
  schema: { parse: (value: unknown) => T },
) {
  let q: T;
  try {
    q = schema.parse(c.req.query());
  } catch {
    throw invalid();
  }
  const offset = Number(q.cursor ?? 0),
    limit = Number(q.limit ?? 16);
  if (!Number.isSafeInteger(offset) || offset < 0) throw invalid();
  return { q, offset, limit };
}
function page<T>(items: T[], offset: number, limit: number) {
  return {
    items: items.slice(0, limit),
    nextCursor: items.length > limit ? String(offset + limit) : null,
  };
}
showcase.get(route("/api/v1/home/services"), async (c) => {
  const { q, offset, limit } = read(c, S.ServicesQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const term = q.q?.toLowerCase() ?? "";
      const [result] = await sql`
 with shops as (
 select s.id,s.name,s.address,s.region,s.created_at,r.name area,d.design->>'cover' cover,d.design->>'coverTone' "coverTone",coalesce(d.design->>'intro','') intro,coalesce(d.design->>'hours','') hours
 from trip.shops s join trip.regions r on s.region=r.id left join trip.storefronts d on d.shop_id=s.id
 where s.active and s.category=${q.category}
 ${q.regionId ? sql`and r.city_id=(select city_id from trip.regions where id=${q.regionId})` : sql``}
 ), services as (
 select s.id, p->>'id' pid,p->>'cover' cover,p->>'currency' currency,(p->>'priceMinor')::int price,
 p->'source'->>'name' name,p->'source'->>'category' category,p->'source'->>'summary' summary,seq
 from shops s join trip.storefronts d on d.shop_id=s.id
 cross join lateral jsonb_array_elements(d.design->'products') with ordinality a(p,seq)
 where p->'active'='true'::jsonb
 ), matches as (
 select s.*,stats.rating,stats.reviews,items.products,items.cheapest
 from shops s
 cross join lateral (select round(avg(m.score),1)::float8 rating,count(*)::int reviews from trip.item_comments m join trip.profiles u on u.id=m.user_id and u.enabled where m.shop_id=s.id and m.section_id='') stats
 cross join lateral (select min(price) filter(where currency='CNY') cheapest,
 jsonb_agg(jsonb_build_object('id',pid,'name',name,'category',category,'cover',cover,'priceMinor',price,'currency',currency,'summary',summary) order by seq) products
 from services p where p.id=s.id
 ${q.service ? sql`and p.category=${q.service}` : sql``}
 ${q.budget ? sql`and currency='CNY' and price<=${Number(q.budget) * 100}` : sql``}
 ${term ? sql`and strpos(lower(concat_ws(' ',s.name,s.address,p.name,p.category)),${term})>0` : sql``}) items
 where true ${q.area ? sql`and s.region=${q.area}` : sql``}
 ${q.service || q.budget ? sql`and items.products is not null` : term ? sql`and (items.products is not null or strpos(lower(concat_ws(' ',s.name,s.address)),${term})>0)` : sql``}
 )
 select (select tabs from trip.service_tabs where category=${q.category}) tabs, (select jsonb_agg(distinct category order by category) from services) categories,
 (select jsonb_agg(distinct jsonb_build_object('id',region,'name',area)) from shops) areas,
 (select jsonb_agg(t) from (select id,name,address,area,cover,"coverTone",intro,hours,rating,reviews,coalesce(products,'[]'::jsonb) products from matches order by
 ${q.sort === "price" ? sql`cheapest asc nulls last,` : q.sort === "new" ? sql`created_at desc,` : sql``} rating desc nulls last,reviews desc,id limit ${limit + 1} offset ${offset}) t) items`;
      return S.ServicesPage.parse({
        ...page(result.items ?? [], offset, limit),
        areas: result.areas ?? [],
        categories: result.categories ?? [],
        serviceTabs: result.tabs,
      });
    }),
  );
});
async function reviews(
  sql: postgres.Sql,
  user: string | undefined,
  rows: Row[],
  offset: number,
  limit: number,
  person?: string,
) {
  const index = new Map(rows.map((a) => [a.id, a]));
  if (!index.size) return page([], offset, limit);
  const list = await comments(sql, user, {
    posts: [...index.keys()],
    offset,
    limit,
    person,
  });
  return page(
    list.map((comment) => ({
      post: card(index.get(comment.postId)!),
      comment,
    })),
    offset,
    limit,
  );
}
function translations(enabled: Set<string>, locale?: string) {
  const codes = locale ? variants(locale).filter((l) => enabled.has(l)) : [];
  return (p: S.Product) => {
    const copy =
      codes.map((code) => p.translations[code]).find(Boolean) ?? p.source;
    return {
      id: p.id,
      cover: p.cover,
      priceMinor: p.priceMinor,
      currency: p.currency,
      ...copy,
    };
  };
}
showcase.get(
  route("/api/v1/shops/{shopId}/products/{productId}"),
  async (c) => {
    const shopId = c.req.param("shopId")!,
      productId = c.req.param("productId")!;
    const { q } = read(c, S.SavedQuery);
    return c.json(
      await withDatabase(dbUrl(c), async (sql) => {
        // Fetch just the published product and language settings in one round trip.
        const [row] = await sql<
          { name: string; product: unknown; codes: string[] }[]
        >`
          select s.name, entry.product,
                 (select coalesce(jsonb_agg(code),'[]'::jsonb) from trip.languages where enabled) as codes
          from trip.shops s join trip.storefronts d on d.shop_id=s.id
          cross join lateral jsonb_array_elements(d.design->'products') as entry(product)
          where s.id=${shopId} and s.active
            and entry.product->>'id'=${productId}
            and entry.product->'active'='true'::jsonb
          limit 1`;
        if (!row) throw missing();
        const product = S.ProductInput.parse(row.product);
        const localize = translations(new Set(row.codes), q.locale);
        return S.ProductDetail.parse({
          ...localize(product),
          shopId,
          shopName: row.name,
        });
      }),
    );
  },
);
showcase.get(route("/api/v1/shops/{shopId}"), async (c) => {
  const shopId = c.req.param("shopId")!,
    user = await userId(c);
  const { q } = read(c, S.SavedQuery);
  return c.json(
    await snapshot(c, !user, () =>
      withDatabase(dbUrl(c), async (sql) => {
        const [{ design: d, summary, codes }, rows] = await Promise.all([
          storeSnapshot(sql, shopId, true, {
            itemId: "",
            sectionId: "",
            locale: q.locale,
          }),
          catalog(sql, { shop: shopId, locale: q.locale, user }),
        ]);
        const localize = translations(new Set(codes), q.locale);
        const recent = rows.at(-1);
        const maps =
          rows.find((a) => a.maps)?.maps ||
          "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(
              [recent?.city, d.name, d.address].filter(Boolean).join(" "),
            );
        return S.StorePage.parse({
          ...d,
          cover: d.cover ?? (recent ? card(recent).cover.url : null),
          maps,
          rating: summary.rating,
          comments: summary.total,
          posts: rows.slice(-12).reverse().map(card),
          products: d.products.filter((p) => p.active).map(localize),
          items: [],
          nextCursor: null,
        });
      }),
    ),
  );
});

const shopPath = route("/api/v1/shops/{shopId}/reviews");
const itemPath = route("/api/v1/shops/{shopId}/items/{itemId}/comments");
async function scope(
  sql: postgres.Sql,
  c: Ctx,
  shop: boolean,
  read?: { user?: string },
) {
  const params = shop
    ? S.StoreKey.safeParse(c.req.param())
    : S.StoreItem.safeParse(c.req.param());
  const query = S.ItemScope.safeParse(c.req.query());
  if (!params.success || !query.success) throw invalid();
  const shopId = params.data.shopId,
    itemId = shop ? "" : c.req.param("itemId")!,
    sectionId = shop ? "" : (query.data.sectionId ?? "");
  const {
    design: d,
    summary,
    saved,
  } = await storeSnapshot(
    sql,
    shopId,
    true,
    read && { ...read, sectionId, itemId },
  );
  if (
    !shop &&
    !(sectionId
      ? d.sections
          .find((s) => s.id === sectionId)
          ?.items.some((i) => i.id === itemId)
      : d.products.some((p) => p.id === itemId && p.active))
  )
    throw missing();
  return { shopId, itemId, sectionId, d, summary, saved };
}
for (const path of [shopPath, itemPath]) {
  showcase.get(path, async (c) => {
    const { offset, limit } = read(c, S.ItemQuery);
    const uid = await userId(c);
    return c.json(
      await withDatabase(dbUrl(c), async (sql) => {
        const { shopId, itemId, sectionId, d, summary, saved } = await scope(
          sql,
          c,
          path === shopPath,
          { user: uid },
        );
        const rows =
          await sql`select m.id,m.content,m.mentions,m.score,to_json(m.images) images,m.anonymous,m.item_id,m.created_at,p.id as uid,p.nickname,p.avatar_url,
 exists(select 1 from trip.staff_access a where a.user_id=p.id and a.enabled and a.role in ('admin','super_admin')) official
 from trip.item_comments m join trip.profiles p on p.id=m.user_id and p.enabled
 where m.shop_id=${shopId} and m.section_id=${sectionId} ${itemId ? sql`and m.item_id=${itemId}` : sql``}
 order by m.created_at desc,m.id desc limit ${limit + 1} offset ${offset}`;
        return S.ItemComments.parse({
          ...summary,
          saved,
          ...page(
            rows.map((r) => ({
              id: r.id,
              content: r.content,
              score: r.score,
              images: r.images,
              mentions: r.mentions,
              productName:
                !itemId && r.item_id
                  ? (d.products.find((p) => p.active && p.id === r.item_id)
                      ?.source.name ?? "已下架商品")
                  : null,
              createdAt: new Date(r.created_at).toISOString(),
              author: r.anonymous
                ? {
                    id: "anonymous",
                    nickname: "匿名用户",
                    avatarUrl: null,
                    badge: null,
                    cityName: null,
                  }
                : {
                    id: r.uid,
                    nickname: r.nickname,
                    avatarUrl: r.avatar_url,
                    cityName: null,
                    badge: r.official ? "官方" : null,
                  },
            })),
            offset,
            limit,
          ),
        });
      }),
    );
  });
  showcase.post(path, async (c) => {
    const uid = (await actor(c)).userId;
    const {
      content,
      images = [],
      mentionIds = [],
      score,
      anonymous = false,
    } = await body(c, S.AddItemComment);
    if (
      (!score && (path === shopPath || anonymous)) ||
      new Set(images).size !== images.length
    )
      throw invalid();
    await withDatabase(dbUrl(c), async (sql) => {
      const { shopId, itemId, sectionId } = await scope(
        sql,
        c,
        path === shopPath,
      );
      await canReview(sql, uid);
      await sql.begin(async (tx) => {
        const mentions = await commentMedia(
          tx,
          uid,
          images,
          mentionIds,
          content,
        );
        await tx`insert into trip.item_comments(shop_id,section_id,item_id,user_id,content,score,images,anonymous,mentions)
 values(${shopId},${sectionId},${itemId},${uid},${content},${score ?? null},array(select jsonb_array_elements_text(${JSON.stringify(images)}::text::jsonb)),${anonymous},${JSON.stringify(mentions)}::text::jsonb)`;
        if (!anonymous) await notifyMentions(tx, uid, mentionIds, content);
      });
    });
    return c.json({ ok: true });
  });
}
async function canReview(sql: postgres.Sql, uid: string) {
  const [user] =
    await sql`select muted from trip.profiles where id=${uid} and enabled`;
  if (!user || user.muted) throw new ApiFailure(403, "MUTED");
}
showcase.post(route("/api/v1/review-images"), async (c) => {
  const uid = (await actor(c)).userId;
  await withDatabase(dbUrl(c), (sql) => canReview(sql, uid));
  return upload(c, uid, undefined, true);
});
showcase.put(route("/api/v1/shops/{shopId}/favorite"), async (c) => {
  const uid = (await actor(c)).userId,
    shopId = c.req.param("shopId")!,
    { active, productId = "" } = await body(c, S.SaveStore);
  await withDatabase(dbUrl(c), async (sql) => {
    if (!active) {
      await sql`delete from trip.store_favorites where user_id=${uid} and shop_id=${shopId} and product_id=${productId}`;
      return;
    }
    const d = await readStore(sql, shopId, true);
    if (productId && !d.products.some((p) => p.active && p.id === productId))
      throw missing();
    await sql`insert into trip.store_favorites(user_id,shop_id,product_id) values(${uid},${shopId},${productId}) on conflict do nothing`;
  });
  return c.json({ ok: true });
});
showcase.get(route("/api/v1/me/store-favorites"), async (c) => {
  const uid = (await actor(c)).userId,
    { offset, limit } = read(c, S.Paging);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const rows =
        await sql`select f.shop_id "shopId",nullif(f.product_id,'') "productId",s.name "shopName",
 coalesce(p.item->'source'->>'name',s.name) "name",coalesce(p.item->>'cover',d.design->>'cover') cover,d.design->>'coverTone' "coverTone"
 from trip.store_favorites f join trip.shops s on s.id=f.shop_id and s.active
 left join trip.storefronts d on d.shop_id=s.id
 left join lateral (select item from jsonb_array_elements(d.design->'products') item where item->>'id'=f.product_id and item->>'active'='true' limit 1) p on f.product_id<>''
 where f.user_id=${uid} and (f.product_id='' or p.item is not null)
 order by f.created_at desc,f.shop_id,f.product_id limit ${limit + 1} offset ${offset}`;
      return S.SavedStores.parse(page([...rows], offset, limit));
    }),
  );
});
async function person(sql: postgres.Sql, id: string) {
  if (id === "editorial")
    return {
      id,
      nickname: "Yellow Trip",
      badge: "官方",
      cityName: null,
      avatarUrl: null,
    };
  const [p] =
    await sql`select id,nickname,avatar_url "avatarUrl",exists(select 1 from trip.staff_access s where s.user_id=p.id and s.enabled and s.role in ('super_admin','admin')) official from trip.profiles p where p.id=${uuidParam(id)} and p.enabled`;
  if (!p) throw missing();
  return S.Author.parse({
    ...p,
    cityName: null,
    badge: p.official ? "官方" : null,
  });
}
// NULL represents the legacy editorial author. Keep indexed UUIDs uncast.
const links = (
  sql: postgres.Sql,
) => sql`select f.user_id member,f.author_id author from trip.follows f join trip.profiles u on u.id=f.user_id and u.enabled join trip.profiles a on a.id=f.author_id and a.enabled
 union all select f.user_id,null::uuid from trip.editorial_followers f join trip.profiles u on u.id=f.user_id and u.enabled`;
const authorMatch = (sql: postgres.Sql, id: string) =>
  id === "editorial" ? sql`author is null` : sql`author=${uuidParam(id)}`;
showcase.get(route("/api/v1/mentions"), async (c) => {
  await actor(c);
  const { q, offset, limit } = read(c, S.MentionQuery);
  const rows = await withDatabase(
    dbUrl(c),
    (sql) => sql`
    select p.id::text id,p.nickname,p.avatar_url "avatarUrl",null "cityName",
      case when a.enabled and a.role in ('super_admin','admin') then '官方' end badge
    from trip.profiles p left join trip.staff_access a on a.user_id=p.id
    where p.enabled and strpos(lower(p.nickname),lower(${q.q}))>0
    order by (lower(p.nickname)=lower(${q.q})) desc, strpos(lower(p.nickname),lower(${q.q})),p.nickname,p.id
    limit ${limit + 1} offset ${offset}`,
  );
  return c.json(S.Connections.parse(page(rows, offset, limit)));
});
showcase.get(route("/api/v1/people/{userId}/connections"), async (c) => {
  const id = c.req.param("userId")!;
  const { q, offset, limit } = read(c, S.ConnectionQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      await person(sql, id);
      const rows =
        await sql`with links as (${links(sql)}),picked as (select ${q.tab === "fans" ? sql`member as id from links where ${authorMatch(sql, id)}` : sql`author as id from links where member=${uuidParam(id)}`} order by coalesce(${q.tab === "fans" ? sql`member` : sql`author`}::text,'editorial') limit ${limit + 1} offset ${offset})
 select coalesce(picked.id::text,'editorial') id,coalesce(p.nickname,'Yellow Trip') nickname,p.avatar_url "avatarUrl",null "cityName",
 case when picked.id is null or (a.enabled and a.role in ('super_admin','admin')) then '官方' end badge
 from picked left join trip.profiles p on p.id=picked.id left join trip.staff_access a on a.user_id=p.id order by coalesce(picked.id::text,'editorial')`;
      return S.Connections.parse(page(rows, offset, limit));
    }),
  );
});
showcase.get(route("/api/v1/people/{userId}"), async (c) => {
  const id = c.req.param("userId")!,
    user = await userId(c);
  const { q, offset, limit } = read(c, S.PeopleQuery);
  return c.json(
    await snapshot(c, !user && q.tab === "posts" && offset === 0, () =>
      withDatabase(dbUrl(c), async (sql) => {
        const [author, [stats], rows] = await Promise.all([
          person(sql, id),
          sql`with links as not materialized (${links(sql)}), visible as not materialized (
 select a.id,a.author_id from trip.articles a left join trip.placements pl on pl.post_id=a.id where a.published_at<=now() and coalesce(pl.recommended,true))
 select (select count(*)::int from links where ${authorMatch(sql, id)}) fans,
 (select count(*)::int from links where member=${uuidParam(id)}) following,
 exists(select 1 from links where member=${user ?? null} and ${authorMatch(sql, id)}) "isFollowing",
 (select count(*)::int from trip.interactions i join visible v on v.id=i.post_id where i.liked and ${id === "editorial" ? sql`v.author_id is null` : sql`v.author_id=${uuidParam(id)}`}) likes,
 (select count(*)::int from trip.comments m join visible v on v.id=m.post_id where m.user_id=${uuidParam(id)}) comments`,
          catalog(sql, {
            person: id,
            window:
              !q.locale && offset === 0 && q.tab !== "comments"
                ? { limit: limit + 1, offset }
                : undefined,
            activity: q.tab,
            user,
            locale: q.locale,
          }),
        ]);
        const payload =
          q.tab === "comments"
            ? await reviews(sql, user, rows, offset, limit, id)
            : page(
                rows
                  .slice(offset, offset + limit + 1)
                  .map((a) => ({ post: card(a) })),
                offset,
                limit,
              );
        const cover =
          q.tab === "posts" && rows[0]
            ? card(rows[0]).cover.url
            : author.avatarUrl;
        return S.PersonPage.parse({ ...stats, ...payload, author, cover });
      }),
    ),
  );
});
