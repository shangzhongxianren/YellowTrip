import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import {
  ApiFailure,
  body,
  dbUrl,
  forbidden,
  route,
  type Bindings,
} from "./http.ts";
import { withDatabase } from "./database.ts";
import { languages, translate, languageCode } from "./languages.ts";

type Operator = S.AdminSnapshot["operator"];
export const storeManagement = new Hono<{
  Bindings: Bindings;
  Variables: { adminId: string; operator: Operator };
}>();
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
const conflict = () => new ApiFailure(409, "STORE_CONFLICT");
const missing = () => new ApiFailure(404, "NOT_FOUND");
const designPath = route("/api/v1/admin/store");

storeManagement.put(route("/api/v1/admin/profile"), async (c) => {
  const { nickname, avatarUrl } = await body(c, S.EditProfile);
  const id = c.get("adminId");
  await withDatabase(dbUrl(c), async (sql) => {
    const rows =
      await sql`update trip.profiles set nickname=${nickname},avatar_url=${avatarUrl}
 where id=${id} and (${avatarUrl}::text is null or exists(select 1 from trip.media where url=${avatarUrl} and duration_ms is null and operator=${id})) returning id`;
    if (!rows.length) throw invalid();
  });
  return c.json({ ok: true });
});

storeManagement.put(route("/api/v1/admin/store-binding"), async (c) => {
  const { userId, shopId } = await body(c, S.StoreBinding);
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (
        !(await tx`select 1 from trip.profiles where id=${userId} for update`)
          .length
      )
        throw missing();
      if (
        !(
          await tx`select 1 from trip.app_users where id=${userId} and (enabled or ${shopId}::text is null)`
        ).length
      )
        throw invalid();
      if (
        shopId &&
        !(await tx`select 1 from trip.shops where id=${shopId} for share`)
          .length
      )
        throw missing();
      await tx`update trip.shop_staff set manages=false where user_id=${userId} and manages`;
      if (shopId)
        await tx`insert into trip.shop_staff(shop_id,user_id,manages) values(${shopId},${userId},true)
 on conflict(shop_id,user_id) do update set manages=true`;
    }),
  );
  return c.json({ ok: true });
});

export async function readStore(
  sql: postgres.Sql,
  id: string,
  publicOnly = false,
) {
  return (await storeSnapshot(sql, id, publicOnly)).design;
}

// Read the published design and its public review totals in one database snapshot.
export async function storeSnapshot(
  sql: postgres.Sql,
  id: string,
  publicOnly: boolean,
  review?: {
    sectionId: string;
    itemId: string;
    user?: string;
    locale?: string;
  },
) {
  const [shop] =
    await sql`select s.name,s.address,s.category,s.active,d.revision,d.design
 ${
   review
     ? sql`,(select jsonb_build_object('rating',round(avg(m.score),1),'total',count(*))
 from trip.item_comments m join trip.profiles p on p.id=m.user_id and p.enabled
 where m.shop_id=s.id and m.section_id=${review.sectionId} ${review.itemId ? sql`and m.item_id=${review.itemId}` : sql``}) summary,
 ${review.user && !review.sectionId ? sql`exists(select 1 from trip.store_favorites where user_id=${review.user} and shop_id=s.id and product_id=${review.itemId})` : sql`false`} saved,
 ${review.locale ? sql`(select jsonb_agg(code) from trip.languages where enabled)` : sql`null`} codes`
     : sql``
 }
 from trip.shops s left join trip.storefronts d on d.shop_id=s.id where s.id=${id}`;
  if (!shop || (publicOnly && !shop.active)) throw missing();
  const design = S.StoreDesign.parse({
    cover: null,
    hours: "",
    intro: "",
    products: [],
    sections: [],
    ...shop.design,
    shopId: id,
    revision: shop.revision ?? 0,
    name: shop.name,
    address: shop.address,
    category: shop.category,
  });
  return {
    design,
    summary: shop.summary as { rating: number | null; total: number },
    saved: shop.saved as boolean,
    codes: (shop.codes ?? []) as string[],
  };
}

function authorize(operator: Operator, id: string) {
  if (operator.role === "merchant" && operator.shopId !== id) throw forbidden();
}
storeManagement.get(designPath, async (c) => {
  const parsed = S.StoreKey.safeParse(c.req.query());
  if (!parsed.success) throw invalid();
  const { shopId } = parsed.data;
  authorize(c.get("operator"), shopId);
  return c.json(await withDatabase(dbUrl(c), (sql) => readStore(sql, shopId)));
});
function images(d: S.Design) {
  const urls = new Set<string>();
  if (d.cover) urls.add(d.cover);
  for (const s of d.sections)
    for (const i of s.items) {
      if (i.image) urls.add(i.image);
      for (const b of i.blocks ?? []) if (b.kind === "image") urls.add(b.url);
    }
  for (const p of d.products) {
    if (p.cover) urls.add(p.cover);
    for (const copy of [p.source, ...Object.values(p.translations)])
      for (const b of copy.blocks) if (b.kind === "image") urls.add(b.url);
  }
  return urls;
}
function unique(items: { id: string }[]) {
  if (new Set(items.map((x) => x.id)).size !== items.length) throw invalid();
}
storeManagement.put(designPath, async (c) => {
  const d = await body(c, S.StoreDesign);
  const staff = c.get("operator"),
    uid = c.get("adminId");
  authorize(staff, d.shopId);
  if (JSON.stringify(d).length > 1000000) throw invalid();
  unique(d.products);
  unique(d.sections);
  for (const s of d.sections) unique(s.items);
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (
        staff.role === "merchant" &&
        !(await tx`select 1 where trip.lock_store_access(${uid},${d.shopId})`)
          .length
      )
        throw forbidden();
      if (
        !(await tx`select id from trip.shops where id=${d.shopId} for update`)
          .length
      )
        throw missing();
      const old = await readStore(tx, d.shopId);
      if (old.revision !== d.revision) throw conflict();
      const enabled = new Set((await languages(tx)).map((x) => x.code));
      for (const p of d.products)
        for (const code of Object.keys(p.translations)) {
          if (
            !enabled.has(code) &&
            !old.products.find((o) => o.id === p.id)?.translations[code]
          )
            throw invalid();
        }
      const allowed = images(old);
      const urls = [...images(d)].filter((u) => !allowed.has(u));
      if (urls.length) {
        const rows =
          await tx`select url from trip.media where duration_ms is null and url in ${tx(urls)} ${staff.role === "merchant" ? tx`and shop_id=${d.shopId}` : tx``}`;
        if (rows.length !== urls.length)
          throw new ApiFailure(400, "MISSING_UPLOAD");
      }
      await tx`update trip.shops set name=${d.name},address=${d.address},category=${d.category} where id=${d.shopId}`;
      const doc = {
        products: d.products,
        sections: d.sections,
        cover: d.cover,
        coverTone: d.cover
          ? (d.coverTone ?? (d.cover === old.cover ? old.coverTone : undefined))
          : undefined,
        intro: d.intro,
        hours: d.hours,
      };
      await tx`insert into trip.storefronts(shop_id,revision,design) values(${d.shopId},1,${JSON.stringify(doc)}::text::jsonb)
 on conflict(shop_id) do update set revision=trip.storefronts.revision+1,design=excluded.design,updated_at=now()`;
    }),
  ).catch((error) => {
    if (error?.code === "23505") throw conflict();
    throw error;
  });
  return c.json({ ...d, revision: d.revision + 1 });
});

storeManagement.post(route("/api/v1/admin/translate-product"), async (c) => {
  const input = await body(c, S.TranslateProduct);
  const code = languageCode(input.code);
  if (!(await withDatabase(dbUrl(c), languages)).some((l) => l.code === code))
    throw invalid();
  const source = input.source;
  const run = (text: string) => translate(c.env.AI, code, text);
  const [name, category, summary] = await Promise.all([
    run(source.name),
    run(source.category),
    run(source.summary),
  ]);
  const blocks: S.Copy["blocks"] = [];
  for (let i = 0; i < source.blocks.length; i += 4) {
    blocks.push(
      ...(await Promise.all(
        source.blocks
          .slice(i, i + 4)
          .map(async (b) =>
            b.kind === "image" ? b : { ...b, text: await run(b.text) },
          ),
      )),
    );
  }
  const copy = S.ProductCopy.safeParse({ name, category, summary, blocks });
  if (!copy.success) throw new ApiFailure(503, "TRANSLATION_FAILED");
  return c.json(copy.data);
});
