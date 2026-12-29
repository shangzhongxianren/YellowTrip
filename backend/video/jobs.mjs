import { withDatabase } from "../src/database.ts";
import { transcode } from "./process.mjs";

export async function processNext(env, container) {
  const db = (fn) => withDatabase(env.HYPERDRIVE.connectionString, fn);
  const [job] = await db(
    (
      sql,
    ) => sql`update trip.video_jobs set status='processing',attempts=attempts+1,next_attempt=now()+interval '16 minutes'
 where id=(select id from trip.video_jobs where status in ('queued','processing') and next_attempt<=now() order by next_attempt limit 1 for update skip locked)
 returning id,source_key,chunks,watermark,attempts`,
  );
  if (!job) {
    const [stale] = await db(
      (sql) =>
        sql`select id,total from trip.video_uploads where expires_at<=now() order by expires_at limit 1`,
    );
    if (stale) {
      await env.MEDIA.delete(
        Array.from(
          { length: stale.total },
          (_, i) => "sealed/" + stale.id + "/" + i,
        ),
      );
      await db(
        (sql) => sql`delete from trip.video_uploads where id=${stale.id}`,
      );
    }
    return;
  }

  try {
    if (job.attempts > 3) throw Error("lease expired");
    if (container.running) await container.destroy();
    container.start({ enableInternet: false });
    const port = container.getTcpPort(8080);
    const result = await transcode(env.MEDIA, job, (path, init) =>
      port.fetch("http://encoder/" + path, init),
    );
    const saved = await db(
      (
        sql,
      ) => sql`update trip.video_jobs set status='ready',source_key=null,renditions=${JSON.stringify(result)}::text::jsonb
 where id=${job.id} and attempts=${job.attempts} and status='processing' returning id`,
    );
    if (saved.length)
      await env.MEDIA.delete(
        Array.from(
          { length: job.chunks },
          (_, i) => "sealed/" + job.id + "/" + i,
        ),
      );
  } catch (error) {
    await db(
      (
        sql,
      ) => sql`update trip.video_jobs set status=case when attempts>=3 then 'failed' else 'queued' end,next_attempt=now()+attempts*interval '2 minutes'
 where id=${job.id} and attempts=${job.attempts} and status='processing'`,
    );
    console.error("Video processing failed", job.id, job.attempts, error.name);
  } finally {
    if (container.running) await container.destroy();
  }
}
