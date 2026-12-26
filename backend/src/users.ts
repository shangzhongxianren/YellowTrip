import { Hono } from "hono";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, route, type Bindings } from "./http.ts";
import { withDatabase } from "./database.ts";
const missing = () => new ApiFailure(404, "NOT_FOUND");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
export const userManagement = new Hono<{
  Bindings: Bindings;
  Variables: { adminId: string };
}>();
userManagement.get(route("/api/v1/admin/users"), async (c) => {
  const q = S.UserSearch.safeParse(c.req.query());
  if (!q.success) throw invalid();
  const term = q.data.q ?? "",
    offset = (Number(q.data.page ?? 1) - 1) * 20;
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const filter = sql`where strpos(lower(nickname),lower(${term}))>0 or strpos(lower(email),lower(${term}))>0 or strpos(id::text,lower(${term}))>0`;
      const [count] =
        await sql`select count(*)::int total from trip.app_users ${filter}`;
      const items =
        await sql`select (select shop_id from trip.shop_staff where manages and user_id=trip.app_users.id) "shopId",id "userId",nickname,email,enabled,muted,created_at::text "createdAt" from trip.app_users ${filter} order by created_at desc,id limit 20 offset ${offset}`;
      return S.UserPage.parse({ items, total: count.total });
    }),
  );
});
userManagement.put(route("/api/v1/admin/moderation"), async (c) => {
  const { userId, action } = await body(c, S.Moderation);
  const [row] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select trip.moderate(${c.get("adminId")},${userId},${action}) ok`,
  );
  if (!row.ok) throw missing();
  return c.json({ ok: true });
});
userManagement.get(route("/api/v1/admin/activity"), async (c) => {
  const parsed = S.ActivityQuery.safeParse(c.req.query());
  if (!parsed.success) throw invalid();
  const { userId, kind, page } = parsed.data;
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      if (!(await sql`select 1 from trip.app_users where id=${userId}`).length)
        throw missing();
      const source = {
        likes: sql`select post_id id,post_id,liked_at stamp,'' content from trip.interactions where user_id=${userId} and liked
 union all select m.id::text,m.post_id,l.liked_at,m.content from trip.comment_likes l join trip.comments m on l.comment_id=m.id where l.user_id=${userId}`,
        saves: sql`select post_id id,post_id,saved_at stamp,'' content from trip.interactions where user_id=${userId} and saved`,
        articles: sql`select id,id post_id,published_at stamp,'' content from trip.articles where author_id=${userId} and published_at<=now()`,
        comments: sql`select id::text,post_id,created_at stamp,content from trip.comments where user_id=${userId}`,
      }[kind];
      const [count] =
        await sql`select count(*)::int total from (${source}) events`;
      const items =
        await sql`select e.id,e.post_id "postId",a.title,e.content,e.stamp::text "at" from (${source}) e join trip.articles a on a.id=e.post_id order by stamp desc nulls last,e.id limit 20 offset ${(Number(page ?? 1) - 1) * 20}`;
      return S.ActivityPage.parse({ items, total: count.total });
    }),
  );
});
