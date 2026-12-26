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
import { withDatabase } from "./database.ts";
import { catalog, card, type Row } from "./catalog.ts";
import { userId } from "./feed.ts";
import { comments } from "./social.ts";
import { readStore } from "./storefront.ts";
import { variants, languages } from "./languages.ts";
export const showcase = new Hono<{ Bindings: Bindings }>();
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
async function translations(sql: postgres.Sql, locale?: string) {
  const enabled = new Set((await languages(sql)).map((l) => l.code));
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
        const d = await readStore(sql, shopId, true);
        const product = d.products.find((p) => p.id === productId && p.active);
        if (!product) throw missing();
        const localize = await translations(sql, q.locale);
        return S.ProductDetail.parse({
          ...localize(product),
          shopId,
          shopName: d.name,
        });
      }),
    );
  },
);
showcase.get(route("/api/v1/shops/{shopId}"), async (c) => {
  const shopId = c.req.param("shopId")!,
    user = await userId(c);
  const { q, offset, limit } = read(c, S.SavedQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const d = await readStore(sql, shopId, true);
      const rows = await catalog(sql, { shop: shopId, locale: q.locale, user });
      const ratings = rows.flatMap((a) =>
        a.authorRating == null ? [] : [a.authorRating],
      );
      const localize = await translations(sql, q.locale);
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
        rating: ratings.length
          ? Math.round(
              (ratings.reduce((x, y) => x + y, 0) * 10) / ratings.length,
            ) / 10
          : null,
        comments: rows.reduce((n, a) => n + a.comments, 0),
        posts: rows.slice(-12).reverse().map(card),
        products: d.products.filter((p) => p.active).map(localize),
        ...(await reviews(sql, user, rows, offset, limit)),
      });
    }),
  );
});

const itemPath = route("/api/v1/shops/{shopId}/items/{itemId}/comments");
async function itemScope(sql: postgres.Sql, c: Ctx) {
  const parsed = S.StoreItem.safeParse(c.req.param()),
    scope = S.ItemScope.safeParse(c.req.query());
  if (!parsed.success || !scope.success) throw invalid();
  const { shopId, itemId } = parsed.data,
    sectionId = scope.data.sectionId ?? "";
  const d = await readStore(sql, shopId, true);
  const found = sectionId
    ? d.sections
        .find((s) => s.id === sectionId)
        ?.items.some((i) => i.id === itemId)
    : d.products.some((p) => p.id === itemId && p.active);
  if (!found) throw missing();
  return { shopId, itemId, sectionId };
}
showcase.get(itemPath, async (c) => {
  const { offset, limit } = read(c, S.ItemQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const { shopId, itemId, sectionId } = await itemScope(sql, c);
      const rows =
        await sql`select m.id,m.content,m.created_at,p.id as uid,p.nickname,p.avatar_url,
 exists(select 1 from trip.staff_access a where a.user_id=p.id and a.enabled and a.role in ('admin','super_admin')) official
 from trip.item_comments m join trip.profiles p on p.id=m.user_id and p.enabled
 where m.shop_id=${shopId} and m.section_id=${sectionId} and m.item_id=${itemId}
 order by m.created_at desc,m.id desc limit ${limit + 1} offset ${offset}`;
      return S.ItemComments.parse(
        page(
          rows.map((r) => ({
            id: r.id,
            content: r.content,
            createdAt: new Date(r.created_at).toISOString(),
            author: {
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
      );
    }),
  );
});
showcase.post(itemPath, async (c) => {
  const uid = (await actor(c)).userId,
    { content } = await body(c, S.AddItemComment);
  await withDatabase(dbUrl(c), async (sql) => {
    const { shopId, itemId, sectionId } = await itemScope(sql, c);
    await sql`insert into trip.item_comments(shop_id,section_id,item_id,user_id,content) values(${shopId},${sectionId},${itemId},${uid},${content})`;
  });
  return c.json({ ok: true });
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
    await sql`select id,nickname,avatar_url "avatarUrl",exists(select 1 from trip.staff_access s where s.user_id=p.id and s.enabled and s.role in ('super_admin','admin')) official from trip.profiles p where p.id::text=${id} and p.enabled`;
  if (!p) throw missing();
  return S.Author.parse({
    ...p,
    cityName: null,
    badge: p.official ? "官方" : null,
  });
}
const links = (
  sql: postgres.Sql,
) => sql`select f.user_id::text member,f.author_id::text author from trip.follows f join trip.profiles u on u.id=f.user_id and u.enabled join trip.profiles a on a.id=f.author_id and a.enabled
 union all select f.user_id::text,'editorial' from trip.editorial_followers f join trip.profiles u on u.id=f.user_id and u.enabled`;
showcase.get(route("/api/v1/people/{userId}/connections"), async (c) => {
  const id = c.req.param("userId")!;
  const { q, offset, limit } = read(c, S.ConnectionQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      await person(sql, id);
      const rows =
        await sql`with links as (${links(sql)}),picked as (select ${q.tab === "fans" ? sql`member as id from links where author` : sql`author as id from links where member`}=${id} order by id limit ${limit + 1} offset ${offset})
 select picked.id,coalesce(p.nickname,'Yellow Trip') nickname,p.avatar_url "avatarUrl",null "cityName",
 case when picked.id='editorial' or (a.enabled and a.role in ('super_admin','admin')) then '官方' end badge
 from picked left join trip.profiles p on p.id::text=picked.id left join trip.staff_access a on a.user_id=p.id order by picked.id`;
      return S.Connections.parse(page(rows, offset, limit));
    }),
  );
});
showcase.get(route("/api/v1/people/{userId}"), async (c) => {
  const id = c.req.param("userId")!,
    user = await userId(c);
  const { q, offset, limit } = read(c, S.PeopleQuery);
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const author = await person(sql, id);
      const [stats] = await sql`with links as (${links(sql)}), visible as (
 select a.id,a.author_id from trip.articles a left join trip.placements pl on pl.post_id=a.id where a.published_at<=now() and coalesce(pl.recommended,true))
 select (select count(*)::int from links where author=${id}) fans,
 (select count(*)::int from links where member=${id}) following,
 exists(select 1 from links where member=${user ?? null} and author=${id}) "isFollowing",
 (select count(*)::int from trip.interactions i join visible v on v.id=i.post_id where i.liked and coalesce(v.author_id::text,'editorial')=${id}) likes,
 (select count(*)::int from trip.comments m join visible v on v.id=m.post_id where m.user_id::text=${id}) comments`;
      const rows = await catalog(sql, {
        person: id,
        activity: q.tab,
        user,
        locale: q.locale,
      });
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
  );
});
