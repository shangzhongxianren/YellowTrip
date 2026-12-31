import { sign } from "./hls.ts";
import { Hono } from "hono";
import * as S from "@yellow-trip/contract/schemas";
import { ApiFailure, body, dbUrl, route, type Bindings } from "./http.ts";
import { withDatabase } from "./database.ts";

export const videoAdmin = new Hono<{ Bindings: Bindings }>();
const path = route("/api/v1/admin/midroll");
const status = route("/api/v1/admin/video");
const invalid = () => new ApiFailure(400, "INVALID_INPUT");
videoAdmin.get(status, async (c) => {
  const [job] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select id,ticket_secret,status,watermark,attempts,case when status in ('queued','failed') then renditions->>'failure' end as failure,case when status='processing' then renditions->'progress' end as progress,
      case when status='ready' then (select json_agg(least((v->>'height')::int,(v->>'width')::int) order by least((v->>'height')::int,(v->>'width')::int))
      from jsonb_each(renditions) as variant(k,v) where k in ('low','high','fhd','qhd') and v ? 'height') end as qualities
      from trip.video_jobs where url=${c.req.query("url") ?? ""}`,
  );
  if (!job) throw invalid();
  if (job.status === "ready") {
    const ticket = [job.id, "none", -1, Date.now() + 1800000].join(".");
    job.previewPath =
      "/api/v1/hls/" +
      ticket +
      "." +
      sign(job.ticket_secret, ticket) +
      "/master.m3u8";
  }
  return c.json(S.VideoStatus.parse(job));
});
videoAdmin.post(status, async (c) => {
  const { url } = await body(c, S.Upload);
  const rows = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`update trip.video_jobs set status='queued',renditions=null,attempts=0,next_attempt=now() where url=${url} and status='failed' and source_key is not null returning id`,
  );
  if (!rows.length) throw invalid();
  return c.json({ ok: true });
});
videoAdmin.get(path, async (c) => {
  const [ad] = await withDatabase(
    dbUrl(c),
    (sql) => sql`select enabled,seconds,to_json(urls) urls from trip.midroll`,
  );
  return c.json(
    S.Midroll.parse(ad ?? { enabled: false, seconds: 30, urls: [] }),
  );
});
videoAdmin.put(path, async (c) => {
  const config = await body(c, S.Midroll);
  const { enabled, seconds, urls } = config;
  if ((enabled && !urls.length) || new Set(urls).size !== urls.length)
    throw invalid();
  await withDatabase(dbUrl(c), async (sql) => {
    if (urls.length) {
      const valid =
        await sql`select j.id from trip.video_jobs j join trip.media m using(url) where j.url in ${sql(urls)} and m.shop_id is null and m.duration_ms<=60000 and (not ${enabled} or j.status='ready')`;
      if (valid.length !== urls.length) throw invalid();
    }
    await sql`insert into trip.midroll(enabled,seconds,urls) values(${enabled},${seconds},array(select jsonb_array_elements_text(${JSON.stringify(urls)}::text::jsonb))) on conflict(slot) do update set enabled=excluded.enabled,seconds=excluded.seconds,urls=excluded.urls`;
  });
  return c.json(config);
});
