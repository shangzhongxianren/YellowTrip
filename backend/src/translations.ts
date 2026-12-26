import { Hono } from "hono";
import type postgres from "postgres";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, route, type Bindings } from "./http.ts";
import { withDatabase } from "./database.ts";
import { languageCode, languages, translate } from "./languages.ts";

export const translations = new Hono<{ Bindings: Bindings }>();
const registry = route("/api/v1/admin/languages");
const path = route("/api/v1/admin/translations");
const conflict = () => new ApiFailure(409, "TRANSLATION_CONFLICT");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
const languageConflict = () => new ApiFailure(409, "LANGUAGE_CONFLICT");

translations.get(registry, async (c) =>
  c.json(S.Languages.parse(await withDatabase(dbUrl(c), languages))),
);
translations.post(registry, async (c) => {
  const code = languageCode((await body(c, S.LanguageKey)).code);
  await withDatabase(dbUrl(c), async (sql) => {
    const rows =
      await sql`insert into trip.languages(code) values(${code}) on conflict(code) do update set enabled=true where not trip.languages.enabled returning code`;
    if (!rows.length) throw languageConflict();
  });
  return c.json({ ok: true });
});
translations.delete(registry, async (c) => {
  const key = S.LanguageKey.safeParse(c.req.query());
  if (!key.success) throw invalid();
  const code = languageCode(key.data.code);
  if (code === "en") throw languageConflict();
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      const [item] =
        await tx`select code from trip.languages where enabled and code=${code} for update`;
      if (!item) throw languageConflict();
      const linked =
        await tx`select 1 from (select languages from trip.countries union all select languages from trip.cities union all select languages from trip.regions) as p where exists (select 1 from jsonb_array_elements_text(p.languages) v where lower(v)=${code}) limit 1`;
      if (linked.length) throw languageConflict();
      await tx`update trip.languages set enabled=false where code=${code}`;
      await tx`update trip.article_translations set status='failed',revision=gen_random_uuid() where code=${code} and status='queued'`;
    }),
  );
  return c.json({ ok: true });
});
translations.post(route("/api/v1/admin/translate-place"), async (c) => {
  const input = await body(c, S.PlaceTranslation);
  const code = languageCode(input.code);
  if (!(await withDatabase(dbUrl(c), languages)).some((x) => x.code === code))
    throw invalid();
  const result = S.TranslatedName.safeParse({
    name: await translate(c.env.AI, code, input.name),
  });
  if (!result.success) throw new ApiFailure(503, "TRANSLATION_FAILED");
  return c.json(result.data);
});
type Source = {
  title: string;
  place: string;
  blocks: S.ArticleDraft["blocks"];
  version: string;
};
function source(row: Source) {
  return {
    title: row.title,
    place: row.place,
    texts: row.blocks.filter((b) => b.type === "text").map((b) => b.value),
  };
}
translations.get(path, async (c) => {
  const query = S.ArticleKey.safeParse(c.req.query());
  if (!query.success) throw invalid();
  const id = query.data.postId;
  return c.json(
    await withDatabase(dbUrl(c), async (sql) => {
      const [post] = await sql<
        Source[]
      >`select title,place,blocks,text_version version from trip.articles where id=${id}`;
      if (!post) throw new ApiFailure(404, "NOT_FOUND");
      const items =
        await sql`select l.code,t.revision,t.content,case when t.post_id is null then 'empty' when t.version<>${post.version} then 'stale' else t.status end status
 from trip.languages l left join trip.article_translations t on t.code=l.code and t.post_id=${id}
 where l.enabled order by l.code='en' desc,l.code`;
      return S.Translations.parse({
        version: post.version,
        source: source(post),
        items,
      });
    }),
  );
});
translations.on(["POST", "PUT"], path, async (c) => {
  const input =
    c.req.method === "PUT"
      ? await body(c, S.TranslationEdit)
      : await body(c, S.TranslationKey);
  const { postId, version, revision } = input;
  const code = languageCode(input.code);
  const content =
    "content" in input ? S.ArticleText.parse(input.content) : null;
  if (!content && !c.env.AI) throw new ApiFailure(503, "TRANSLATION_FAILED");
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      const [lang] =
        await tx`select code from trip.languages where enabled and code=${code} for share`;
      const [post] = await tx<
        Source[]
      >`select title,place,blocks,text_version version from trip.articles where id=${postId} for update`;
      if (!lang || !post || post.version !== version) throw conflict();
      const texts = source(post).texts;
      if (
        content &&
        (content.texts.length !== texts.length ||
          texts.some((v, i) => v.trim() && !content.texts[i].trim()))
      )
        throw invalid();
      const [old] =
        await tx`select revision,status,version from trip.article_translations where post_id=${postId} and code=${code} for update`;
      if (
        (old?.revision ?? null) !== revision ||
        (!content && old?.status === "queued" && old.version === version)
      )
        throw conflict();
      await tx`insert into trip.article_translations(post_id,code,version,status,content)
 values(${postId},${code},${version},${content ? "manual" : "queued"},${content ? tx.json(content) : null})
 on conflict(post_id,code) do update set status=excluded.status,version=excluded.version,revision=gen_random_uuid(),
 content=case when excluded.status='manual' then excluded.content when trip.article_translations.version=excluded.version then trip.article_translations.content end,
 lease=null,progress='[]',attempts=0,due=now()`;
    }),
  );
  return c.json({ ok: true });
});

export function splitText(value: string) {
  const chars = Array.from(value);
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += 1000)
    chunks.push(chars.slice(i, i + 1000).join(""));
  return chunks;
}
type Job = Source & {
  post_id: string;
  code: string;
  lease: string;
  progress: string[];
  attempts: number;
};
export async function processTranslations(url: string, ai: Bindings["AI"]) {
  if (!ai) return;
  const jobs = await withDatabase(
    url,
    (sql) => sql<Job[]>`with pending as (
 select t.post_id,t.code from trip.article_translations t
 join trip.articles a on a.id=t.post_id and a.text_version=t.version
 join trip.languages l on l.code=t.code and l.enabled
 where t.status='queued' and t.due<=now() order by t.due limit 3 for update of t skip locked)
 update trip.article_translations t set due=now()+interval '3 minutes',lease=gen_random_uuid()
 from pending p,trip.articles a where t.post_id=p.post_id and t.code=p.code and a.id=p.post_id
 returning t.*,a.title,a.place,a.blocks`,
  );
  await Promise.all(
    jobs.map(async (job) => {
      const fields = [job.title, job.place, ...source(job).texts].map(
        splitText,
      );
      const parts = fields.flat();
      const done = job.progress;
      const where = (sql: postgres.Sql) =>
        sql`post_id=${job.post_id} and code=${job.code} and lease=${job.lease} and status='queued'`;
      try {
        for (const part of parts.slice(done.length, done.length + 5))
          done.push(await translate(ai, job.code, part));
        if (done.length < parts.length) {
          await withDatabase(
            url,
            (sql) =>
              sql`update trip.article_translations set progress=${sql.json(done)},due=now(),attempts=0 where ${where(sql)}`,
          );
          return;
        }
        let index = 0;
        const [title, place, ...texts] = fields.map((chunks) =>
          chunks.map(() => done[index++]).join(""),
        );
        const content = S.ArticleText.parse({ title, place, texts });
        await withDatabase(
          url,
          (sql) =>
            sql`update trip.article_translations set content=${sql.json(content)},status='translated',progress='[]',revision=gen_random_uuid() where ${where(sql)}`,
        );
      } catch {
        await withDatabase(
          url,
          (sql) =>
            sql`update trip.article_translations set attempts=attempts+1,status=case when attempts>=2 then 'failed' else 'queued' end,due=now()+interval '30 seconds' where ${where(sql)}`,
        );
      }
    }),
  );
}
