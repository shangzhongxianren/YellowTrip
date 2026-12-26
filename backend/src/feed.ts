import { Hono } from "hono";
import * as S from "@yellow-trip/contract/schemas";
import {
  ApiFailure,
  body,
  dbUrl,
  route,
  type Bindings,
  type Ctx,
} from "./http.ts";
import { readNavigation } from "./navigation.ts";
import { regionList } from "./places.ts";
import { actor } from "./auth.ts";
import { withDatabase } from "./database.ts";
import { catalog, card, detail } from "./catalog.ts";
import { pick, score, type Entry, type History } from "./rank.ts";
export const feed = new Hono<{ Bindings: Bindings }>();
export const userId = async (c: Ctx) =>
  c.req.header("Authorization") ? (await actor(c)).userId : undefined;
const invalid = () => new ApiFailure(400, "FILTER");
function query<T>(c: Ctx, schema: { parse: (x: unknown) => T }) {
  try {
    return schema.parse(c.req.query());
  } catch {
    throw invalid();
  }
}
feed.get(route("/api/v1/regions"), async (c) => {
  const q = query(c, S.Coordinates);
  return c.json(
    await withDatabase(dbUrl(c), (sql) => regionList(sql, q, undefined, true)),
  );
});
feed.get(route("/api/v1/home/config"), async (c) => {
  const { regionId, locale } = query(c, S.HomeQuery);
  const { channels, shortcuts } = await withDatabase(dbUrl(c), async (sql) => {
    if (!(await regionList(sql, { locale }, regionId)).items.length)
      return { channels: [], shortcuts: [] };
    return readNavigation(sql);
  });
  return c.json(
    S.HomeConfig.parse({
      regionId,
      searchHint: "搜索文章、#话题、地点或商户",
      version: 2,
      channels,
      shortcuts: shortcuts.map((x) => ({
        id: x.id,
        label: x.title,
        page: x.page,
        iconKey: x.iconKey,
        iconUrl: x.iconUrl,
        target: x.channelId
          ? { kind: "channel", targetId: x.channelId }
          : { kind: "category", targetId: x.id },
      })),
    }),
  );
});
type Snapshot = {
  items: Entry[];
  history: History;
  page?: ReturnType<typeof S.Feed.parse>;
};
feed.get(route("/api/v1/feed"), async (c) => {
  const q = query(c, S.FeedQuery),
    user = q.mode === "following" ? (await actor(c)).userId : await userId(c);
  const audience = JSON.stringify([
    user ?? "guest",
    q.regionId,
    q.locale,
    q.mode,
    q.categoryId,
    q.channelId,
    ...[q.lat, q.lng].map((x) => (x ? Number(x).toFixed(2) : null)),
    q.limit,
  ]);
  const page = await withDatabase(dbUrl(c), async (sql) => {
    await sql`select trip.settle()`;
    const rows = await catalog(sql, { ...q, user });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const now = Date.now();
    const initial: Snapshot = {
      items: rows.map((r) => {
        const plain = q.mode === "following";
        const values = score(
          {
            ...r,
            tier: r.campaign_mode === "impression" && !user ? null : r.tier,
          },
          q.mode === "nearby",
          now,
        );
        return {
          id: r.id,
          shopId: r.shopId,
          publishedAt: r.publishedAt!,
          campaignId: r.campaign_id,
          natural: plain ? 0 : values.natural,
          total: plain ? 0 : values.total,
        };
      }),
      history: { index: 0, last: -5, shops: {} },
    };
    return sql.begin(async (tx) => {
      let state = initial;
      if (q.cursor) {
        const [record] =
          await tx`select items from trip.snapshots where id::text=${q.cursor} and audience=${audience} and created_at>now()-interval '10 minutes' for update`;
        if (!record) throw invalid();
        state = record.items;
        if (state.page)
          return {
            ...state.page,
            items: state.page.items.filter((x) => byId.has(x.id)),
          };
      }
      const list = state.items.filter((x) => byId.has(x.id)),
        history = state.history;
      const items: S.Card[] = [];
      while (list.length && items.length < Number(q.limit ?? 20)) {
        const { item, promoted } = pick(list, history);
        const row = byId.get(item.id)!;
        const value = card(row);
        if (promoted) {
          if (
            row.campaign_id !== item.campaignId ||
            !row.tier ||
            score(row, q.mode === "nearby").total ===
              score(row, q.mode === "nearby").natural
          ) {
            item.total = item.natural;
            continue;
          }
          const [plan] =
            await tx`select * from trip.campaigns where id=${item.campaignId} and status='active' and expires_at>now() and remaining>0 for update`;
          if (!plan) {
            item.total = item.natural;
            continue;
          }
          if (plan.mode === "impression") {
            if (!user) {
              item.total = item.natural;
              continue;
            }
            const [reservation] =
              await tx`insert into trip.impressions(campaign_id,post_id,user_id,local_day)
 select ${plan.id},${item.id},${user},(now() at time zone ${row.country === "日本" ? "Asia/Tokyo" : "Asia/Shanghai"})::date
 where (select count(*) from trip.impressions where campaign_id=${plan.id} and confirmed_at is null)<${plan.remaining}
 on conflict do nothing returning id`;
            if (!reservation) {
              item.total = item.natural;
              continue;
            }
            value.impressionId = reservation.id;
          }
          history.last = history.index;
          history.shops[item.shopId!] = history.index;
          value.promoted = true;
        }
        history.index++;
        items.push(value);
        list.splice(list.indexOf(item), 1);
      }
      let nextCursor = null;
      if (list.length) {
        const [next] =
          await tx`insert into trip.snapshots(audience,items) values(${audience},${JSON.stringify({ items: list, history })}::text::jsonb) returning id`;
        nextCursor = next.id;
      }
      const result = S.Feed.parse({ items, nextCursor });
      if (q.cursor)
        await tx`update trip.snapshots set items=${JSON.stringify({ page: result })}::text::jsonb where id::text=${q.cursor}`;
      return result;
    });
  });
  return c.json(page);
});
feed.get(route("/api/v1/search"), async (c) => {
  const q = query(c, S.SearchQuery),
    user = await userId(c);
  const rows = await withDatabase(dbUrl(c), (sql) =>
    catalog(sql, { ...q, user }),
  );
  const start = Number(q.cursor ?? 0),
    end = start + Number(q.limit ?? 20);
  if (!Number.isSafeInteger(start) || start < 0) throw invalid();
  return c.json(
    S.Search.parse({
      items: rows
        .slice(start, end)
        .map((x) => ({ kind: "post", post: card(x) })),
      nextCursor: end < rows.length ? String(end) : null,
    }),
  );
});
feed.get(route("/api/v1/posts/{postId}"), async (c) => {
  const q = query(c, S.DetailQuery),
    user = await userId(c),
    id = c.req.param("postId")!;
  const result = await withDatabase(dbUrl(c), async (sql) => {
    const [row] = await catalog(sql, { ...q, user, id });
    if (!row) throw new ApiFailure(404, "NOT_FOUND");
    const [view] =
      await sql`insert into trip.views(post_id,user_id) values(${id},${user ?? null}) returning id`;
    const related = await catalog(sql, {
      locale: q.locale,
      lat: q.lat,
      lng: q.lng,
      user,
      regionId: row.region_id,
      relatedTo: id,
    });
    return detail(
      row,
      view.id,
      related
        .sort(
          (a, b) =>
            Number(b.category === row.category) -
              Number(a.category === row.category) ||
            score(b).natural - score(a).natural,
        )
        .slice(0, 4)
        .map(card),
    );
  });
  return c.json(result);
});
feed.post(route("/api/v1/posts/{postId}/view"), async (c) => {
  const user = await userId(c),
    id = c.req.param("postId")!,
    { proof } = await body(c, S.EventProof);
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      const confirmed =
        await tx`update trip.views set confirmed_at=now() where id::text=${proof} and post_id=${id}
 and user_id is not distinct from ${user ?? null}::uuid and confirmed_at is null
 and created_at between now()-interval '30 minutes' and now()-interval '3 seconds' returning id`;
      if (confirmed.length && user)
        await tx`insert into trip.interactions(post_id,user_id,viewed_at) values(${id},${user},now())
 on conflict(post_id,user_id) do update set viewed_at=now()`;
    }),
  );
  return c.json({ ok: true });
});
feed.post(route("/api/v1/posts/{postId}/impression"), async (c) => {
  const user = (await actor(c)).userId,
    id = c.req.param("postId")!,
    { proof } = await body(c, S.EventProof);
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      const [event] =
        await tx`select * from trip.impressions where id::text=${proof} and post_id=${id} and user_id=${user}
 and created_at between now()-interval '2 minutes' and now()-interval '1 second' for update`;
      if (!event || event.confirmed_at) return;
      const [plan] =
        await tx`update trip.campaigns set remaining=remaining-1,locked_minor=locked_minor-unit_minor,
 status=case when remaining=1 then 'ended' else status end where id=${event.campaign_id} and status='active'
 and expires_at>now() and remaining>0 and mode='impression' returning *`;
      if (!plan) return;
      await tx`update trip.impressions set confirmed_at=now() where id=${event.id}`;
      await tx`update trip.shops set locked_minor=locked_minor-${plan.unit_minor} where id=${plan.shop_id}`;
      await tx`insert into trip.journal(shop_id,reference,debit,credit,amount_minor) values(${plan.shop_id},${"view:" + proof},'locked','revenue',${plan.unit_minor})`;
    }),
  );
  return c.json({ ok: true });
});
