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
