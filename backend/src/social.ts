import { channel } from "./chatEvents.ts";
import { chats, command } from "./chat.ts";
import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { withDatabase, uuidParam } from "./database.ts";
import {
  ApiFailure,
  body,
  dbUrl,
  route,
  type Bindings,
  type Ctx,
} from "./http.ts";
import { actor, bearer, digest, pushExpiry } from "./auth.ts";
import { userId } from "./feed.ts";
import { catalog, card } from "./catalog.ts";
const missing = () => new ApiFailure(404, "NOT_FOUND");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
export const social = new Hono<{ Bindings: Bindings }>();
social.get(route("/api/v1/me/settings"), async (c) => {
  const uid = (await actor(c)).userId;
  const [settings] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select nickname,avatar_url "avatarUrl",comment_notifications "commentNotifications" from trip.profiles where id=${uid} and enabled`,
  );
  if (!settings) throw missing();
  return c.json(S.AccountSettings.parse(settings));
});
social.put(route("/api/v1/me/profile"), async (c) => {
  const uid = (await actor(c)).userId;
  const { nickname, avatarUrl } = await body(c, S.EditProfile);
  const updated = await withDatabase(
    dbUrl(c),
    (
      sql,
    ) => sql`update trip.profiles set nickname=${nickname},avatar_url=${avatarUrl}
 where id=${uid} and enabled and (avatar_url is not distinct from ${avatarUrl}::text or ${avatarUrl}::text is null or exists(
 select 1 from trip.media where operator=${uid} and url=${avatarUrl} and duration_ms is null and shop_id is null)) returning id`,
  );
  if (!updated.length) throw invalid();
  return c.json({ ok: true });
});
social.put(route("/api/v1/me/comment-notifications"), async (c) => {
  const uid = (await actor(c)).userId;
  const { active } = await body(c, S.Toggle);
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      await tx`update trip.profiles set comment_notifications=${active} where id=${uid}`;
      if (!active)
        await tx`delete from trip.push_jobs j using trip.messages m where j.message_id=m.id and m.recipient=${uid} and m.kind in ('post_comment','comment_reply')`;
    }),
  );
  return c.json({ ok: true });
});
social.put(route("/api/v1/me/push-device"), async (c) => {
  const user = (await actor(c)).userId;
  const { token, expiresAt } = await body(c, S.PushDevice);
  const hash = await digest(bearer(c));
  const expiry = Math.min(expiresAt, await pushExpiry(c));
  if (!Number.isFinite(expiry)) throw invalid();
  if (expiry <= Date.now()) throw invalid();
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      await tx`delete from trip.push_devices where session_hash=${hash} and token<>${token}`;
      await tx`insert into trip.push_devices(token,owner_id,session_hash,expires_at) values(${token},${user},${hash},${new Date(expiry)})
 on conflict(token) do update set owner_id=excluded.owner_id,session_hash=excluded.session_hash,expires_at=excluded.expires_at`;
    }),
  );
  return c.json({ ok: true });
});
async function notify(
  sql: postgres.Sql,
  sender: string,
  to: string | null,
  kind: typeof S.Interaction._output,
  post: string,
  text: string,
  comment?: string,
) {
  if (!to || sender === to) return;
  await sql`with added as (
 insert into trip.messages(recipient,sender,kind,post_id,comment_id,body)
 select id,${sender},${kind},${post},${comment ?? null},${text} from trip.profiles where id=${to} and enabled and (comment_notifications or ${kind}::text not in ('post_comment','comment_reply')) returning id,recipient)
 insert into trip.push_jobs(message_id,device_id) select a.id,d.id from added a join trip.push_devices d on d.owner_id=a.recipient and d.expires_at>now()`;
}
for (const action of ["like", "save"] as const) {
  social.put(route(`/api/v1/posts/{postId}/${action}`), async (c) => {
    const uid = (await actor(c)).userId,
      id = c.req.param("postId")!,
      { active } = await body(c, S.Toggle);
    const count = await withDatabase(dbUrl(c), (sql) =>
      sql.begin(async (tx) => {
        const col = tx(action === "like" ? "liked" : "saved"),
          changed = tx(action === "like" ? "liked_at" : "saved_at");
        const [post] =
          await tx`select id,title,author_id from trip.articles where id=${id} and published_at<=now() for update`;
        if (!post) throw missing();
        const result =
          await tx`insert into trip.interactions(post_id,user_id,${col},${changed}) values(${id},${uid},${active},now())
 on conflict(post_id,user_id) do update set ${col}=${active},${changed}=now() where trip.interactions.${col} is distinct from ${active}`;
        if (action === "like" && active && result.count)
          await notify(
            tx,
            uid,
            post.author_id,
            "post_like",
            id,
            "赞了你的文章《" + post.title + "》",
          );
        const [stats] =
          await tx`select likes,saves from trip.stats where post_id=${id}`;
        return action === "like" ? stats.likes : stats.saves;
      }),
    );
    return c.json(S.Reaction.parse({ active, count }));
  });
}
social.put(route("/api/v1/users/{userId}/follow"), async (c) => {
  const uid = (await actor(c)).userId,
    target = c.req.param("userId")!,
    { active } = await body(c, S.Toggle);
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      const id =
        target === "editorial"
          ? ((
              await tx`select user_id from trip.staff_access where enabled and role='super_admin'`
            )[0]?.user_id ?? target)
          : target;
      if (uid === id) throw invalid();
      if (id === "editorial") {
        if (active)
          await tx`insert into trip.editorial_followers(user_id) values(${uid}) on conflict do nothing`;
        else
          await tx`delete from trip.editorial_followers where user_id=${uid}`;
        return;
      }
      const [profile] =
        await tx`select id from trip.profiles where id=${uuidParam(id)} and enabled`;
      if (!profile) throw missing();
      if (active) {
        const rows =
          await tx`insert into trip.follows values(${uid},${id}) on conflict do nothing returning user_id`;
        if (rows.length)
          await tx`insert into trip.messages(recipient,sender,body) values(${id},${uid},'关注了你')`;
      } else
        await tx`delete from trip.follows where user_id=${uid} and author_id=${id}`;
    }),
  );
  return c.json({ isFollowing: active, isBlocked: false });
});
function paging(c: Ctx) {
  const value = S.Paging.safeParse(c.req.query());
  if (!value.success) throw invalid();
  const offset = Number(value.data.cursor ?? 0),
    limit = Number(value.data.limit ?? 20);
  if (!Number.isSafeInteger(offset) || offset < 0) throw invalid();
  return { offset, limit };
}
function page<T>(items: T[], offset: number, limit: number) {
  return {
    items: items.slice(0, limit),
    nextCursor: items.length > limit ? String(offset + limit) : null,
  };
}
const author = (id: string, nickname: string) => ({
  id,
  nickname,
  avatarUrl: null,
  cityName: null,
  badge: null,
});
export async function commentMedia(
  sql: postgres.Sql,
  uid: string,
  images: string[] = [],
  ids: string[] = [],
  content = "",
) {
  if (images.length) {
    const valid =
      await sql`select url from trip.media where operator=${uid} and duration_ms is null and url in ${sql(images)}`;
    if (
      valid.length !== images.length ||
      new Set(images).size !== images.length
    )
      throw invalid();
  }
  if (!ids.length) return [];
  const matched = await sql`select p.id::text id,p.nickname from trip.profiles p
    where p.enabled and p.id::text in ${sql(ids)} and (
      exists(select 1 from trip.follows f where f.user_id=${uid} and f.author_id=p.id)
      or strpos(${content}::text,'@'||p.nickname)>0)
 union all select 'editorial','Yellow Trip' from trip.editorial_followers where user_id=${uid} and 'editorial' in ${sql(ids)}`;
  if (matched.length !== ids.length || new Set(ids).size !== ids.length)
    throw invalid();
  return ids.map((id) => ({
    id,
    nickname: matched.find((p) => p.id === id)!.nickname as string,
  }));
}
export async function notifyMentions(
  sql: postgres.Sql,
  uid: string,
  ids: string[],
  content: string,
  skip?: string,
) {
  const recipients = ids.filter(
    (id) => id !== skip && id !== uid && id !== "editorial",
  );
  if (recipients.length)
    await sql`insert into trip.messages(recipient,sender,body) select p.id,${uid},${"在评论中提到了你 · " + content} from trip.profiles p where p.enabled and p.comment_notifications and p.id::text in ${sql(recipients)}`;
}
export async function comments(
  sql: postgres.Sql,
  user: string | undefined,
  filter: {
    post?: string;
    posts?: string[];
    person?: string;
    root?: string;
    id?: string;
    hot?: boolean;
    limit: number;
    offset: number;
  },
) {
  const base = sql`
 select m.id,m.post_id,m.content,m.user_id,m.created_at,m.root_id,m.reply_to,m.mentions,to_json(m.images) photos,u.avatar_url,u.nickname,r.user_id target,t.nickname target_name,
 (select count(*)::int from trip.comments a join trip.profiles au on au.id=a.user_id and au.enabled where a.root_id=m.id) replies,
 (select count(*)::int from trip.comment_likes l where l.comment_id=m.id) likes,
 exists(select 1 from trip.comment_likes l where l.comment_id=m.id and l.user_id=${user ?? null}) liked
 from trip.comments m join trip.profiles u on u.id=m.user_id join trip.articles p on p.id=m.post_id
 left join trip.comments r on r.id=m.reply_to left join trip.profiles t on t.id=r.user_id
 where p.published_at<=now() and u.enabled`;
  const main = sql`${base}
 ${filter.person ? sql`and m.user_id=${uuidParam(filter.person)}` : sql``}
 ${filter.posts ? sql`and m.post_id in ${sql(filter.posts)}` : filter.id ? sql`and m.id=${uuidParam(filter.id)}` : filter.root ? sql`and m.root_id=${uuidParam(filter.root)}` : sql`and m.post_id=${filter.post!} and m.root_id is null`}
 order by ${filter.hot ? sql`likes desc,` : sql``}m.created_at desc,m.id limit ${filter.limit + 1} offset ${filter.offset}`;
  // Limit the parent page before selecting ranked replies for each visible thread.
  const rows = await (filter.post && !filter.root
    ? sql`
    select thread.*, (
      select coalesce(json_agg(preview order by preview.likes desc,preview.created_at desc,preview.id),'[]'::json)
      from (
        ${base} and m.root_id=thread.id and m.post_id=thread.post_id
        order by likes desc,m.created_at desc,m.id limit 3
      ) preview
    ) as top_replies
    from (${main}) thread
    order by ${filter.hot ? sql`thread.likes desc,` : sql``}thread.created_at desc,thread.id`
    : main);
  const parse = (r: postgres.Row) =>
    S.Comment.parse({
      id: r.id,
      postId: r.post_id,
      content: r.content,
      images: r.photos,
      mentions: r.mentions,
      author: { ...author(r.user_id, r.nickname), avatarUrl: r.avatar_url },
      createdAt: new Date(r.created_at).toISOString(),
      rootId: r.root_id,
      replyTo: r.reply_to
        ? { commentId: r.reply_to, userId: r.target, nickname: r.target_name }
        : null,
      replyCount: r.replies,
      likeCount: r.likes,
      viewer: { liked: r.liked, canReply: true },
    });
  return rows.map((r) => ({
    ...parse(r),
    ...(r.top_replies ? { topReplies: r.top_replies.map(parse) } : {}),
  }));
}
for (const path of [
  "/api/v1/posts/{postId}/comments",
  "/api/v1/comments/{rootId}/replies",
] as const) {
  social.get(route(path), async (c) => {
    const uid = await userId(c),
      { offset, limit } = paging(c);
    const items = await withDatabase(dbUrl(c), (sql) =>
      comments(sql, uid, {
        offset,
        limit,
        post: c.req.param("postId"),
        root: c.req.param("rootId"),
        hot: c.req.query("sort") !== "latest",
      }),
    );
    return c.json(page(items, offset, limit));
  });
}
social.post(route("/api/v1/posts/{postId}/comments"), async (c) => {
  const uid = (await actor(c)).userId,
    id = c.req.param("postId")!,
    data = await body(c, S.NewComment);
  const key = S.Id.safeParse(c.req.header("Idempotency-Key"));
  if (!key.success) throw invalid();
  let recipient: string | undefined;
  const result = await withDatabase(dbUrl(c), async (sql) => {
    const row = await sql.begin(async (tx) => {
      const [profile] =
        await tx`select muted,enabled from trip.profiles where id=${uid}`;
      if (!profile?.enabled) throw new ApiFailure(401, "BANNED");
      if (profile.muted) throw new ApiFailure(403, "MUTED");
      const [post] =
        await tx`select author_id from trip.articles where id=${id} and published_at<=now() for share`;
      if (!post) throw missing();
      const [parent] = data.replyToId
        ? await tx`select * from trip.comments where id=${uuidParam(data.replyToId)} and post_id=${id}`
        : [];
      if (data.replyToId && !parent) throw missing();
      const { images = [], mentionIds = [] } = data;
      const mentions = await commentMedia(
        tx,
        uid,
        images,
        mentionIds,
        data.content,
      );
      const photos = tx`array(select jsonb_array_elements_text(${JSON.stringify(images)}::text::jsonb))`;
      const [saved] =
        await tx`insert into trip.comments(post_id,user_id,content,root_id,reply_to,request_key,images,mentions)
 values(${id},${uid},${data.content},${parent?.root_id ?? parent?.id ?? null},${parent?.id ?? null},${key.data},${photos},${JSON.stringify(mentions)}::text::jsonb) on conflict do nothing returning id`;
      if (!saved) {
        const [duplicate] =
          await tx`select id from trip.comments where user_id=${uid} and request_key=${key.data} and post_id=${id} and content=${data.content} and images=${photos} and (select coalesce(jsonb_agg(e->>'id' order by ord),'[]') from jsonb_array_elements(mentions) with ordinality t(e,ord))=${JSON.stringify(mentionIds)}::text::jsonb and reply_to is not distinct from ${parent?.id ?? null}::uuid`;
        if (!duplicate) throw invalid();
        return duplicate;
      }
      const to = parent?.user_id ?? post.author_id;
      if (to && to !== uid) recipient = to;
      await notifyMentions(tx, uid, mentionIds, data.content, to);
      await notify(
        tx,
        uid,
        to,
        parent ? "comment_reply" : "post_comment",
        id,
        (parent ? "回复了你的评论" : "评论了你的文章") +
          " · " +
          (data.content || "[图片]"),
        saved.id,
      );
      return saved;
    });
    if (recipient && c.env.CHAT_EVENTS) {
      const signal = channel(c.env.CHAT_EVENTS)
        .fetch(
          new Request("https://events/notify", {
            method: "POST",
            body: JSON.stringify(["u:" + recipient]),
          }),
        )
        .catch(() => undefined);
      try {
        c.executionCtx.waitUntil(signal);
      } catch {
        await signal;
      }
    }
    const [comment] = await comments(sql, uid, {
      id: row.id,
      limit: 1,
      offset: 0,
    });
    const [stats] =
      await sql`select count(*)::int total,(count(*) filter(where root_id=${comment.rootId}))::int replies from trip.comments where post_id=${id}`;
    return S.Posted.parse({
      comment,
      commentCount: stats.total,
      rootReplyCount: comment.rootId ? stats.replies : null,
    });
  });
  return c.json(result);
});
social.delete(route("/api/v1/comments/{commentId}/thread"), async (c) => {
  const uid = (await actor(c)).userId;
  const id = uuidParam(c.req.param("commentId")!);
  const [result] = await withDatabase(
    dbUrl(c),
    (sql) => sql`select trip.delete_own_thread(${id},${uid}) as ok`,
  );
  if (!result.ok) throw missing();
  return c.json({ ok: true });
});
social.delete(route("/api/v1/comments/{commentId}"), async (c) => {
  const uid = (await actor(c)).userId;
  const id = uuidParam(c.req.param("commentId")!);
  const [result] = await withDatabase(
    dbUrl(c),
    (sql) => sql`select trip.delete_own_comment(${id},${uid}) as ok`,
  );
  if (!result.ok) throw missing();
  return c.json({ ok: true });
});
social.put(route("/api/v1/comments/{commentId}/like"), async (c) => {
  const user = (await actor(c)).userId,
    id = c.req.param("commentId")!,
    { active } = await body(c, S.Toggle);
  const count = await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      const [target] =
        await tx`select m.id,m.user_id,m.post_id,m.content from trip.comments m join trip.articles a on a.id=m.post_id join trip.profiles p on p.id=m.user_id where m.id=${uuidParam(id)} and a.published_at<=now() and p.enabled`;
      if (!target) throw missing();
      if (active) {
        const added =
          await tx`insert into trip.comment_likes values(${id},${user}) on conflict do nothing`;
        if (added.count)
          await notify(
            tx,
            user,
            target.user_id,
            "comment_like",
            target.post_id,
            "赞了你的评论 · " + (target.content || "[图片]"),
            id,
          );
      } else
        await tx`delete from trip.comment_likes where comment_id=${id} and user_id=${user}`;
      const [n] =
        await tx`select count(*)::int total from trip.comment_likes where comment_id=${id}`;
      return n.total;
    }),
  );
  return c.json({ active, count });
});
social.get(route("/api/v1/me/saved"), async (c) => {
  const user = (await actor(c)).userId,
    { limit, offset } = paging(c);
  const rows = await withDatabase(dbUrl(c), (sql) =>
    catalog(sql, {
      user,
      saved: true,
      locale: S.Language.safeParse(c.req.query("locale")).data,
    }),
  );
  return c.json(page(rows.slice(offset).map(card), offset, limit));
});
social.get(route("/api/v1/me/chats"), async (c) =>
  chats(c, (await actor(c)).userId),
);
social.post(route("/api/v1/me/chats"), async (c) =>
  command(c, (await actor(c)).userId),
);
function inboxFilter(c: Ctx) {
  const parsed = S.InboxFilter.safeParse(c.req.query());
  if (!parsed.success) throw invalid();
  return parsed.data.group ?? null;
}
// Historical follows and mentions predate the interaction kind column.
const inboxCategory = (sql: postgres.Sql) =>
  sql`case when m.kind in ('post_like','comment_like') then 'likes' when m.kind is null and m.body='关注了你' then 'fans' else 'comments' end`;
async function inboxCounts(sql: postgres.Sql, user: string) {
  const rows =
    await sql`select distinct on (category) category,n,id,created_at,kind,post_id from (select m.id,m.created_at,m.kind,m.post_id, ${inboxCategory(sql)} category,count(*) over(partition by ${inboxCategory(sql)})::int n from trip.messages m where recipient=${user} and chat_line is null and not seen) grouped order by category,created_at desc,id desc`;
  const counts = { likes: 0, comments: 0, fans: 0 };
  for (const r of rows) counts[r.category as S.InboxCategory] = r.n;
  const latest = rows.find((r) => r.category === "comments");
  return S.Unread.parse({
    unreadCount: counts.likes + counts.comments + counts.fans,
    ...counts,
    latestComment: latest?.post_id
      ? {
          id: latest.id,
          postId: latest.post_id,
          created: latest.created_at.toISOString(),
          reply: latest.kind === "comment_reply",
        }
      : undefined,
  });
}
social.get(route("/api/v1/me/messages"), async (c) => {
  const group = inboxFilter(c);
  const user = (await actor(c)).userId,
    { limit, offset } = paging(c);
  const rows = await withDatabase(
    dbUrl(c),
    async (sql) =>
      sql`select m.*,p.nickname,p.avatar_url,${inboxCategory(sql)} category from trip.messages m join trip.profiles p on m.sender=p.id where recipient=${user} and chat_line is null ${group ? sql`and ${inboxCategory(sql)}=${group}` : sql``} order by m.created_at desc,m.id desc limit ${limit + 1} offset ${offset}`,
  );
  return c.json(
    S.Messages.parse(
      page(
        rows.map((r) => ({
          id: r.id,
          text: r.body,
          kind: r.kind ?? undefined,
          postId: r.post_id ?? undefined,
          commentId: r.comment_id ?? undefined,
          author: { ...author(r.sender, r.nickname), avatarUrl: r.avatar_url },
          group: r.category,
          created: r.created_at.toISOString(),
          unread: !r.seen,
        })),
        offset,
        limit,
      ),
    ),
  );
});
social.get(route("/api/v1/me/messages/unread-count"), async (c) => {
  const user = (await actor(c)).userId;
  return c.json(await withDatabase(dbUrl(c), (sql) => inboxCounts(sql, user)));
});
social.put(route("/api/v1/me/messages/read-all"), async (c) => {
  const user = (await actor(c)).userId,
    group = inboxFilter(c);
  const messageId = c.req.query("messageId");
  if (messageId !== undefined && !uuidParam(messageId)) throw invalid();
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      await sql`update trip.messages m set seen=true where recipient=${user} ${messageId ? sql`and m.id=${messageId}` : sql``} and chat_line is null and not seen ${group ? sql`and ${inboxCategory(sql)}=${group}` : sql``}`;
      return inboxCounts(sql, user);
    }),
  );
});
