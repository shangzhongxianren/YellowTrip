import { storePicture, readPicture } from "./chatImages.ts";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, forbidden, type Ctx } from "./http.ts";
import { withDatabase } from "./database.ts";
import { processPush } from "./push.ts";
import { readStore } from "./storefront.ts";
import { channel } from "./chatEvents.ts";
import type postgres from "postgres";

type Operator = S.AdminSnapshot["operator"];
const missing = () => new ApiFailure(404, "NOT_FOUND");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
// Staff routes require CASL Chat grants as well as this row scope.
function scope(sql: postgres.Sql, user: string, staff?: Operator) {
  if (!staff) return sql`t.customer=${user}`;
  if (staff.role === "merchant" && staff.shopId)
    return sql`t.shop_id=${staff.shopId}`;
  if (["super_admin", "admin", "support"].includes(staff.role))
    return sql`true`;
  throw forbidden();
}
export async function chats(c: Ctx, user: string, staff?: Operator) {
  const q = S.ChatQuery.safeParse(c.req.query());
  if (!q.success) throw invalid();
  const { id, before, image, after } = q.data;
  if (after && (!id || before || image || q.data.listen)) throw invalid();
  if (image) {
    if (!id) throw invalid();
    const [line] = await withDatabase(
      dbUrl(c),
      (sql) =>
        sql`select l.image_ref from trip.chat_lines l join trip.chats t on t.id=l.chat where t.id=${id} and l.id=${image} and ${scope(sql, user, staff)}`,
    );
    if (!line?.image_ref) throw missing();
    return c.json(
      S.Chats.parse({
        threads: [],
        lines: [],
        more: false,
        imageData: await readPicture(c, line.image_ref),
      }),
    );
  }
  if (q.data.listen) {
    if (!c.env.CHAT_EVENTS)
      return c.json({ threads: [], lines: [], more: false });
    const tag = !staff
      ? "u:" + user
      : staff.role === "merchant"
        ? "s:" + staff.shopId
        : "desk";
    const r = await channel(c.env.CHAT_EVENTS).fetch(
      new Request("https://events/issue", { method: "POST", body: tag }),
    );
    return c.json(
      S.Chats.parse({
        ticket: await r.text(),
        threads: [],
        lines: [],
        more: false,
      }),
    );
  }
  return withDatabase(dbUrl(c), async (sql) => {
    const threads =
      await sql`select ${after ? sql`(select seq from trip.chat_lines where chat=t.id and id=${after}) cursor_seq,` : sql``}t.id,t.shop_id "shopId",s.name shop,(select design->>'cover' from trip.storefronts where shop_id=t.shop_id) cover,p.nickname customer,p.avatar_url avatar,t.preview,t.updated,
 (select count(*)::int from trip.chat_lines l where l.chat=t.id and not l.seen and l.staff<>${!!staff}) unread
 from trip.chats t join trip.shops s on s.id=t.shop_id join trip.profiles p on p.id=t.customer
 where ${scope(sql, user, staff)} ${id ? sql`and t.id=${id}` : sql``} order by t.updated desc,t.id`;
    if (id && !threads.length) throw missing();
    const seq = threads[0]?.cursor_seq;
    const forward = seq != null;
    const rows = id
      ? await sql`select id,staff,body as text,product,image_ref is not null as "hasImage",created from trip.chat_lines where chat=${id}
 ${before ? sql`and seq<(select seq from trip.chat_lines where id=${before} and chat=${id})` : sql``}
 ${forward ? sql`and seq>${seq} order by seq asc` : sql`order by seq desc`} limit 51`
      : [];
    const lines = rows.slice(0, 50);
    if (!forward) lines.reverse();
    return c.json(
      S.Chats.parse({
        after: forward ? after : undefined,
        threads: threads.map((t) => ({
          ...t,
          updated: t.updated.toISOString(),
        })),
        lines: lines.map((l) => ({ ...l, created: l.created.toISOString() })),
        more: rows.length > 50,
      }),
    );
  });
}

export async function command(c: Ctx, user: string, staff?: Operator) {
  const a = await body(c, S.ChatAction);
  let tags: string[] = [];
  let push = false;
  let stored: string | undefined;
  const id = await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (a.type === "open") {
        if (staff) throw forbidden();
        const [thread] =
          await tx`insert into trip.chats(customer,shop_id) select ${user},id from trip.shops where id=${a.shopId} and active
 on conflict(customer,shop_id) do update set customer=excluded.customer returning id`;
        if (!thread) throw missing();
        tags = ["u:" + user, "s:" + a.shopId, "desk"];
        return thread.id;
      }
      const [thread] =
        await tx`select t.* from trip.chats t where t.id=${a.id} and ${scope(tx, user, staff)} for update`;
      if (!thread) throw missing();
      tags = ["u:" + thread.customer, "s:" + thread.shop_id, "desk"];
      if (a.type === "read") {
        await tx`with marked as (update trip.chat_lines set seen=true where chat=${a.id} and staff<>${!!staff} and not seen
 and seq<=(select seq from trip.chat_lines where id=${a.through} and chat=${a.id}) returning id)
 update trip.messages set seen=true where chat_line in (select id from marked)`;
        return a.id;
      }
      if (
        !staff &&
        (await tx`select muted from trip.profiles where id=${user}`)[0].muted
      )
        throw forbidden();
      let product: S.Store["products"][number] | undefined;
      if (a.type === "product") {
        const design = await readStore(tx, thread.shop_id, true);
        const item = design.products.find(
          (v) => v.active && v.id === a.productId,
        );
        if (!item) throw missing();
        product = S.ProductSummary.parse({ ...item, ...item.source });
      }
      const text =
        a.type === "text"
          ? a.text
          : a.type === "image"
            ? "[图片]"
            : "[商品] " + product!.name;
      const [line] =
        await tx`insert into trip.chat_lines(chat,sender,staff,body,product,request_id)
 values(${a.id},${user},${!!staff},${text},${product ? tx.json(product) : null}::jsonb,${a.key})
 on conflict do nothing returning id`;
      if (line) {
        if (a.type === "image") {
          const ref = await storePicture(c, a.jpeg);
          stored = ref.object;
          await tx`update trip.chat_lines set image_ref=${tx.json(ref)} where id=${line.id}`;
        }
        await tx`update trip.chats set preview=left(${text},100),updated=clock_timestamp() where id=${a.id}`;
        if (staff && thread.customer !== user) {
          const jobs = await tx`with sent as (
 insert into trip.messages(recipient,sender,body,kind,chat_line) values(${thread.customer},${user},'商家咨询回复','chat',${line.id}) returning id,recipient)
 insert into trip.push_jobs(message_id,device_id) select s.id,d.id from sent s join trip.push_devices d on d.owner_id=s.recipient and d.expires_at>now()`;
          push = jobs.count > 0;
        }
      }
      return a.id;
    }),
  ).catch(async (error) => {
    if (stored) await c.env.MEDIA?.delete(stored).catch(() => undefined);
    throw error;
  });
  const jobs: Promise<unknown>[] = [];
  if (push && c.env.FCM_SERVICE_ACCOUNT)
    jobs.push(
      processPush(dbUrl(c), c.env.FCM_SERVICE_ACCOUNT).catch(() =>
        console.warn("Push deferred"),
      ),
    );
  if (c.env.CHAT_EVENTS) {
    jobs.push(
      channel(c.env.CHAT_EVENTS)
        .fetch(
          new Request("https://events/notify", {
            method: "POST",
            body: JSON.stringify(tags),
          }),
        )
        .catch(() => undefined),
    );
  }
  const notify = Promise.all(jobs);
  try {
    (
      c as Ctx & { executionCtx: { waitUntil(p: Promise<unknown>): void } }
    ).executionCtx.waitUntil(notify);
  } catch {
    await notify;
  }
  return c.json({ id });
}
