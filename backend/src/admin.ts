import { videoAdmin } from "./videoAdmin.ts";
import { chats, command } from "./chat.ts";
import { adminAbility } from "@yellow-trip/contract/permissions";
import { allowsRequest } from "./permissions.ts";
import { Hono } from "hono";
import { sql as query } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import * as S from "@yellow-trip/contract/schemas";
import {
  ApiFailure,
  forbidden,
  body,
  dbUrl,
  route,
  type Bindings,
} from "./http.ts";
import { userManagement } from "./users.ts";
import { storeManagement } from "./storefront.ts";
import { navigation } from "./navigation.ts";
import { translations } from "./translations.ts";
import { placeManagement } from "./places.ts";
import { operator } from "./auth.ts";
import { withDatabase } from "./database.ts";
import { shops } from "./models.ts";
import { catalog, adminRow } from "./catalog.ts";
import { uploadPart } from "./videoParts.ts";
import { upload } from "./media.ts";
import { quote } from "./rank.ts";
const invalid = (message: S.ErrorCode) => new ApiFailure(400, message);
const conflict = (message: S.ErrorCode) => new ApiFailure(409, message);
export const admin = new Hono<{
  Bindings: Bindings;
  Variables: {
    ability: ReturnType<typeof adminAbility>;
    adminId: string;
    identity: ReturnType<typeof S.Identity.parse>;
    operator: S.AdminSnapshot["operator"];
  };
}>();
admin.use("/api/v1/admin/*", async (c, next) => {
  const { identity, ...staff } = await operator(c);
  const ability = adminAbility(staff.role);
  if (!allowsRequest(ability, c.req.method, c.req.path)) throw forbidden();
  c.set("ability", ability);
  c.set("adminId", identity.userId);
  c.set("identity", identity);
  c.set("operator", staff);
  await next();
});
admin.get(route("/api/v1/admin/chats"), (c) =>
  chats(c, c.get("adminId"), c.get("operator")),
);
admin.post(route("/api/v1/admin/chats"), (c) =>
  command(c, c.get("adminId"), c.get("operator")),
);
admin.route("/", storeManagement);
admin.route("/", userManagement);
admin.route("/", placeManagement);
admin.route("/", translations);
admin.route("/", navigation);
admin.route("/", videoAdmin);
const staffPath = route("/api/v1/admin/staff");
admin.get(staffPath, async (c) =>
  c.json(
    S.StaffList.parse(
      await withDatabase(
        dbUrl(c),
        (sql) =>
          sql`select email,name,role,shop_id "shopId",enabled,subject is not null as claimed,coalesce(subject=${c.get("adminId")},false) "subjectIsSelf" from trip.admin_invites order by role='super_admin' desc,enabled desc,email`,
      ),
    ),
  ),
);
admin.on(["POST", "PUT"], staffPath, async (c) => {
  const input = await body(c, S.StaffInput);
  const [result] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select trip.save_staff(${c.get("adminId")},${input.email},${input.name},${input.role},${input.enabled},${c.req.method === "PUT"},${input.shopId ?? null}) as saved`,
  );
  if (!result.saved && c.get("operator").role === "admin") throw forbidden();
  if (!result.saved) throw conflict("STAFF_CONFLICT");
  return c.json({ ok: true });
});
admin.post(route("/api/v1/admin/video-part"), (c) =>
  uploadPart(c, c.get("adminId")),
);
admin.post(route("/api/v1/admin/media"), async (c) =>
  upload(c, c.get("adminId"), c.get("operator").shopId),
);
admin.get(route("/api/v1/admin/data"), async (c) => {
  const result = await withDatabase(dbUrl(c), async (sql) => {
    const operator = c.get("operator");
    const identity = c.get("identity");
    if (operator.role === "support")
      return S.AdminData.parse({
        operator,
        identity,
        shops: [],
        articles: [],
        users: [],
        receipts: [],
        campaigns: [],
        metrics: [],
      });
    if (operator.role === "merchant") {
      const shops =
        await sql`select s.id,s.region,s.name,s.category,s.address,s.active,0 "balanceMinor",0 "lockedMinor" from trip.shops s join trip.merchant_access m on m.shop_id=s.id where m.user_id=${identity.userId} and s.id=${operator.shopId!}`;
      if (!shops.length) throw forbidden();
      return S.AdminData.parse({
        operator,
        identity,
        shops,
        articles: [],
        users: [],
        receipts: [],
        campaigns: [],
        metrics: [],
      });
    }
    const ability = c.get("ability");
    const review =
      ability.cannot("read", "Dashboard") ||
      ability.cannot("read", "Merchant") ||
      ability.cannot("read", "Billing");
    if (!review) await sql`select trip.settle()`;
    // Drizzle changes timestamp decoding on the shared client. Map native dates first.
    const articles = (await catalog(sql, { admin: true })).map((a) =>
      adminRow(review ? { ...a, tier: null } : a),
    );
    const merchants = await drizzle(sql)
      .select()
      .from(shops)
      .orderBy(shops.createdAt, shops.id);
    if (review) {
      const linked = new Set(articles.map((a) => a.shopId));
      return S.AdminData.parse({
        operator,
        identity,
        articles,
        shops: merchants
          .filter((m) => linked.has(m.id))
          .map((m) => ({ ...m, balanceMinor: 0, lockedMinor: 0, address: "" })),
        users: [],
        receipts: [],
        campaigns: [],
        metrics: [],
      });
    }
    const [receipts, campaigns, metrics] = await Promise.all([
      sql`select id,shop_id "shopId",amount_minor "amountMinor",after_minor "afterMinor",ref,memo,created_at::text "createdAt" from trip.credits order by created_at desc`,
      sql`select id,shop_id "shopId",post_id "postId",target_city "targetCityId",tier,mode,quantity,remaining,unit_minor "unitMinor",locked_minor "lockedMinor",status from trip.campaigns order by created_at desc`,
      sql`
 with bounds as (select (now() at time zone 'Asia/Shanghai')::date as today),
 days as (select today-i as metric_day from bounds,generate_series(0,59) i),
 views as (select (confirmed_at at time zone 'Asia/Shanghai')::date metric_day,count(distinct user_id)::int active,count(*)::int views
 from trip.views,bounds where confirmed_at >= ((today-59)::timestamp at time zone 'Asia/Shanghai') group by 1),
 articles as (select (published_at at time zone 'Asia/Shanghai')::date metric_day,count(*)::int posts
 from trip.articles,bounds where published_at >= ((today-59)::timestamp at time zone 'Asia/Shanghai') group by 1),
 comments as (select (created_at at time zone 'Asia/Shanghai')::date metric_day,count(*)::int comments
 from trip.comments,bounds where created_at >= ((today-59)::timestamp at time zone 'Asia/Shanghai') group by 1)
 select metric_day::text as "date",coalesce(v.active,0) active,coalesce(v.views,0) views,
 coalesce(a.posts,0) posts,coalesce(c.comments,0) comments
 from days left join views v using(metric_day) left join articles a using(metric_day) left join comments c using(metric_day) order by metric_day`,
    ]);
    return S.AdminData.parse({
      articles,
      operator,
      identity,
      shops: merchants,
      users: [],
      receipts,
      campaigns,
      metrics,
    });
  });
  return c.json(result);
});
admin.put(route("/api/v1/admin/shops"), async (c) => {
  const data = await body(c, S.ShopInput);
  await withDatabase(dbUrl(c), (sql) =>
    drizzle(sql).transaction(async (tx) => {
      await tx
        .insert(shops)
        .values(data)
        .onConflictDoUpdate({ target: shops.id, set: data });
      // Storefront edits also include the name, address and business category.
      await tx.execute(
        query`insert into trip.storefronts(shop_id,revision,design) values(${data.id},1,'{}'::jsonb) on conflict(shop_id) do update set revision=trip.storefronts.revision+1,updated_at=now()`,
      );
    }),
  );
  return c.json({ ok: true });
});
// Existing project-owned preview files are not user uploads.
function preview(b: S.ArticleDraft["blocks"][number], cdn?: string) {
  if (
    b.type === "image" &&
    /^https:\/\/mock\.yellowtrip\.example\/photos\/[0-8]$/.test(b.value)
  )
    return true;
  return (
    cdn === "https://media-dev.mewpupu.com" &&
    ((b.type === "image" && b.value === cdn + "/travel.png") ||
      (b.type === "video" &&
        b.value === cdn + "/sample.mp4" &&
        b.durationMs === 24000) ||
      (b.type === "video" &&
        b.value === "https://yellow-trip-admin-dev.pages.dev/forest-walk.mp4" &&
        b.durationMs === 60000))
  );
}
export function validatePost(p: S.ArticleDraft, cdn?: string, legacy?: string) {
  if ((p.lat === null) !== (p.lng === null)) throw invalid("COORDINATES");
  if (
    p.googleMapsUrl &&
    !/^https:\/\/(?:(?:www\.)?google\.com\/maps(?:\/|\?|$)|maps\.google\.com\/|maps\.app\.goo\.gl\/|goo\.gl\/maps\/)/i.test(
      p.googleMapsUrl,
    )
  )
    throw invalid("MAP_URL");
  if (
    p.publish &&
    !p.blocks.some((b) => b.type === (p.video ? "video" : "image"))
  )
    throw invalid("MISSING_MEDIA");
  for (const b of p.blocks) {
    if (b.type === "text") continue;
    if (preview(b, cdn)) continue;
    if (
      ![cdn, legacy && legacy + "/storage/v1/object/public"].some(
        (origin) =>
          origin &&
          b.value.startsWith(origin + "/trip-media/") &&
          /^[-a-f0-9]{36}\.(jpg|png|webp|mp4|m3u8)$/.test(
            b.value.slice(origin.length + "/trip-media/".length),
          ),
      )
    )
      throw invalid("MEDIA_URL");
    if (
      (b.type === "video") !== /\.(mp4|m3u8)$/.test(b.value) ||
      (b.type === "video" && !b.durationMs)
    )
      throw invalid("INVALID_VIDEO");
  }
}
admin.put(route("/api/v1/admin/articles"), async (c) => {
  const p = await body(c, S.ArticleInput);
  validatePost(p, c.env.MEDIA_CDN, c.env.SUPABASE_URL);
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      if (p.recommended === false && !p.channelId) throw invalid("NAV_LINK");
      if (
        p.channelId &&
        !(
          await tx`select id from trip.channels where id=${p.channelId} for share`
        ).length
      )
        throw conflict("NAV_CONFLICT");
      if (
        p.categoryId &&
        !(
          await tx`select id from trip.shortcuts where id=${p.categoryId} and channel_id is null for share`
        ).length
      )
        throw conflict("NAV_CONFLICT");
      const media = p.blocks.filter(
        (b) => b.type !== "text" && !preview(b, c.env.MEDIA_CDN),
      );
      const covers = p.blocks.flatMap((b) =>
        b.posterUrl ? [b.posterUrl] : [],
      );
      if (covers.length) {
        if (
          p.blocks.some(
            (b) =>
              b.posterUrl &&
              (b.type !== "video" ||
                !b.posterUrl.startsWith(c.env.MEDIA_CDN + "/trip-media/") ||
                !b.posterUrl.endsWith(".jpg")),
          )
        )
          throw invalid("MEDIA_URL");
        const uploaded =
          await tx`select url from trip.media where url in ${tx(covers)} and duration_ms is null and shop_id is null`;
        if (covers.some((url) => !uploaded.some((row) => row.url === url)))
          throw invalid("MISSING_UPLOAD");
      }
      let pending = false;
      if (media.length) {
        // Hold the job locks through article commit so readiness cannot race the publication request.
        await tx`select id from trip.video_jobs where url in ${tx(media.map((b) => b.value))} order by id for share`;
        const allowed =
          await tx`select m.url,m.duration_ms,j.status from trip.media m left join trip.video_jobs j on j.url=m.url where m.url in ${tx(media.map((b) => b.value))}`;
        for (const block of media) {
          const asset = allowed.find((a) => a.url === block.value);
          if (!asset) throw invalid("MISSING_UPLOAD");
          if (block.value.endsWith(".m3u8") && asset.status !== "ready") {
            if (!asset.status) throw invalid("MISSING_UPLOAD");
            pending = true;
          }
          if (asset.duration_ms) block.durationMs = asset.duration_ms;
        }
      }
      if (
        p.shopId &&
        !(
          await tx`select id from trip.shops where id=${p.shopId} and region=${p.regionId} and active for share`
        ).length
      )
        throw invalid("SHOP_REGION");
      const active =
        await tx`select shop_id from trip.campaigns where post_id=${p.id} and status='active' for update`;
      if (active.length && active[0].shop_id !== p.shopId)
        throw conflict("ACTIVE_SHOP");
      if (
        pending &&
        (active.length ||
          (!p.publish &&
            (
              await tx`select 1 from trip.articles where id=${p.id} and published_at is not null`
            ).length))
      )
        throw conflict("VIDEO_PENDING");
      await tx`insert into trip.articles(id,title,shop_id,region_id,author_id,place,lat,lng,maps,video,blocks,weight,published_at,publish_pending)
 values(${p.id},${p.title},${p.shopId},${p.regionId},${c.get("adminId")},${p.place},${p.lat},${p.lng},${p.googleMapsUrl},${p.video},${JSON.stringify(p.blocks)}::text::jsonb,${p.weight},case when ${p.publish && !pending} then now() end,${p.publish && pending})
 on conflict(id) do update set title=excluded.title,shop_id=excluded.shop_id,region_id=excluded.region_id,place=excluded.place,
 lat=excluded.lat,lng=excluded.lng,maps=excluded.maps,video=excluded.video,blocks=excluded.blocks,weight=excluded.weight,
 updated_at=now(),publish_pending=excluded.publish_pending,published_at=case when not excluded.publish_pending then coalesce(trip.articles.published_at,excluded.published_at) end`;
      const topics = [...new Set((p.topics ?? []).map((t) => t.toLowerCase()))];
      if (!S.Topics.safeParse(topics).success) throw invalid("INVALID_INPUT");
      await tx`insert into trip.placements(topics,official,post_id,channel_id,category_id,recommended,author_rating)
 values(array(select jsonb_array_elements_text(${JSON.stringify(topics)}::text::jsonb)),true,${p.id},${p.channelId ?? null},${p.categoryId ?? null},${p.recommended ?? true},${p.authorRating ?? null})
 on conflict(post_id) do update set topics=${p.topics === undefined ? tx`trip.placements.topics` : tx`excluded.topics`},channel_id=${p.channelId === undefined ? tx`trip.placements.channel_id` : tx`excluded.channel_id`},
 category_id=${p.categoryId === undefined ? tx`trip.placements.category_id` : tx`excluded.category_id`},
 recommended=${p.recommended === undefined ? tx`trip.placements.recommended` : tx`excluded.recommended`},
 author_rating=${p.authorRating === undefined ? tx`trip.placements.author_rating` : tx`excluded.author_rating`}`;
    }),
  );
  return c.json({ ok: true });
});
admin.post(route("/api/v1/admin/credits"), async (c) => {
  const data = await body(c, S.Credit);
  const receipt = await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      const [shop] =
        await tx`select id from trip.shops where id=${data.shopId} and active for update`;
      if (!shop) throw invalid("SHOP_INACTIVE");
      const [prev] = await tx`select * from trip.credits where ref=${data.ref}`;
      if (prev) {
        if (
          prev.shop_id !== data.shopId ||
          prev.amount_minor !== data.amountMinor ||
          prev.memo !== data.memo
        )
          throw conflict("DUPLICATE_RECEIPT");
        return prev;
      }
      const [total] =
        await tx`select coalesce(sum(amount_minor),0)::int amount from trip.credits where shop_id=${data.shopId} and (created_at at time zone 'Asia/Shanghai')::date=(now() at time zone 'Asia/Shanghai')::date`;
      if (total.amount + data.amountMinor > 2000000)
        throw invalid("DAILY_LIMIT");
      const [wallet] =
        await tx`update trip.shops set balance_minor=balance_minor+${data.amountMinor} where id=${data.shopId} returning balance_minor`;
      const [row] =
        await tx`insert into trip.credits(shop_id,amount_minor,after_minor,ref,memo,operator)
 values(${data.shopId},${data.amountMinor},${wallet.balance_minor},${data.ref},${data.memo},${c.get("adminId")}) returning *`;
      await tx`insert into trip.journal(shop_id,reference,debit,credit,amount_minor,operator)
 values(${data.shopId},${"credit:" + row.id},'cash','available',${data.amountMinor},${c.get("adminId")})`;
      return row;
    }),
  );
  return c.json(
    S.Receipt.parse({
      ...data,
      id: receipt.id,
      afterMinor: receipt.after_minor,
      createdAt: receipt.created_at.toISOString(),
    }),
  );
});
admin.post(route("/api/v1/admin/campaigns"), async (c) => {
  const p = await body(c, S.CampaignInput),
    price = quote(p);
  if (!price) throw invalid("QUANTITY");
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      await tx`select trip.settle()`;
      const [post] =
        await tx`select a.id,r.city_id from trip.articles a join trip.regions r on r.id=a.region_id where a.id=${p.postId} and a.shop_id=${p.shopId} and a.published_at<=now() for update of a`;
      if (!post) throw invalid("CAMPAIGN_POST");
      const market = p.targetCityId ?? post.city_id;
      if (
        p.targetCityId &&
        !(await tx`select 1 from trip.regions where city_id=${market} limit 1`)
          .length
      )
        throw invalid("CAMPAIGN_POST");
      if (
        (
          await tx`select 1 from trip.placements where post_id=${p.postId} and feed_city<>${market}`
        ).length
      )
        throw invalid("CAMPAIGN_POST");
      const [prev] = await tx`select * from trip.campaigns where id=${p.id}`;
      if (prev) {
        if (
          prev.post_id !== p.postId ||
          prev.shop_id !== p.shopId ||
          prev.target_city !== market ||
          prev.tier !== p.tier ||
          prev.mode !== p.mode ||
          prev.quantity !== p.quantity
        )
          throw conflict("DUPLICATE_CAMPAIGN");
        return;
      }
      if (
        (
          await tx`select id from trip.campaigns where post_id=${p.postId} and status='active'`
        ).length
      )
        throw conflict("ACTIVE_CAMPAIGN");
      const wallet =
        await tx`update trip.shops set balance_minor=balance_minor-${price.cost},locked_minor=locked_minor+${price.cost}
 where id=${p.shopId} and active and balance_minor>=${price.cost} returning id`;
      if (!wallet.length) throw invalid("BALANCE");
      await tx`insert into trip.campaigns(id,shop_id,post_id,operator,tier,mode,quantity,remaining,unit_minor,locked_minor,target_city)
 values(${p.id},${p.shopId},${p.postId},${c.get("adminId")},${p.tier},${p.mode},${p.quantity},${price.units},${price.unit},${price.cost},${market})`;
      await tx`insert into trip.journal(shop_id,reference,debit,credit,amount_minor,operator) values(${p.shopId},${"lock:" + p.id},'available','locked',${price.cost},${c.get("adminId")})`;
    }),
  );
  return c.json({ ok: true });
});
