import { withDatabase } from "../src/database.ts";
import { transcode } from "./process.mjs";

export async function deleteSource(bucket, id, count) {
  for (let start = 0; start < count; start += 1000)
    await bucket.delete(
      Array.from(
        { length: Math.min(1000, count - start) },
        (_, i) => "sealed/" + id + "/" + (start + i),
      ),
    );
}

export async function processNext(env, container, storage) {
  const db = (fn) => withDatabase(env.HYPERDRIVE.connectionString, fn);
  const current = await storage?.get("encoding");
  const [job] = current
    ? await db(
        (
          sql,
        ) => sql`update trip.video_jobs set next_attempt=now()+interval '16 minutes'
  where id=${current.id} and attempts=${current.attempts} and status='processing'
  returning id,attempts,chunks,watermark,case when ${!current.started} then source_key end as source_key`,
      )
    : await db(
        (
          sql,
        ) => sql`update trip.video_jobs set status='processing',renditions=null,attempts=attempts+1,next_attempt=now()+interval '16 minutes'
 where id=(select id from trip.video_jobs where status in ('queued','processing') and next_attempt<=now() order by next_attempt limit 1 for update skip locked)
 returning id,source_key,chunks,watermark,attempts`,
      );
  if (!job) {
    if (current) {
      if (container.running) await container.destroy();
      await storage.delete("encoding");
      return;
    }
    const [stale] = await db(
      (sql) =>
        sql`select id,total from trip.video_uploads where expires_at<=now() order by expires_at limit 1`,
    );
    if (stale) {
      await deleteSource(env.MEDIA, stale.id, stale.total);
      await db(
        (sql) => sql`delete from trip.video_uploads where id=${stale.id}`,
      );
    }
    return;
  }

  let continuing = false;
  try {
    if (job.attempts > 3) throw Error("lease expired");
    if (!current) {
      if (container.running) await container.destroy();
      container.start({ enableInternet: false });
    } else if (!container.running) throw Error("Encoder stopped");
    const progress = storage
      ? (current ?? { id: job.id, attempts: job.attempts })
      : undefined;
    const port = container.getTcpPort(8080);
    const result = await transcode(
      env.MEDIA,
      job,
      (path, init) => port.fetch("http://encoder/" + path, init),
      progress,
    );
    if (!result) {
      if (progress.progress) {
        await db(
          (
            sql,
          ) => sql`update trip.video_jobs set renditions=${JSON.stringify({ progress: progress.progress })}::text::jsonb
        where id=${job.id} and attempts=${job.attempts} and status='processing'`,
        );
      }
      await storage.put("encoding", progress);
      await storage.setAlarm(
        Date.now() + (progress.more || !progress.started ? 300 : 4000),
      );
      continuing = true;
      return;
    }
    const saved = await db(
      (
        sql,
      ) => sql`update trip.video_jobs set status='ready',source_key=null,renditions=${JSON.stringify(result)}::text::jsonb
 where id=${job.id} and attempts=${job.attempts} and status='processing' returning id`,
    );
    if (saved.length) await deleteSource(env.MEDIA, job.id, job.chunks);
  } catch (error) {
    // Persist only a safe category, never encoder output, source keys or URLs.
    const reason = [
      "Encoder stopped",
      "Encoder rejected",
      "Container startup timeout",
      "Encoder unavailable",
      "lease expired",
    ].includes(error.message)
      ? "container"
      : ["Missing source", "Source upload"].includes(error.message)
        ? "source"
        : [
              "Encode failed",
              "Invalid rendition",
              "Missing base rendition",
            ].includes(error.message)
          ? "encode"
          : "storage";
    await db(
      (
        sql,
      ) => sql`update trip.video_jobs set status=case when attempts>=3 then 'failed' else 'queued' end,renditions=jsonb_build_object('failure',${reason}::text),next_attempt=now()+attempts*interval '1 minute'
 where id=${job.id} and attempts=${job.attempts} and status='processing'`,
    );
    console.error(
      "Video processing failed",
      job.id,
      job.attempts,
      error.name,
      reason,
    );
  } finally {
    if (!continuing) {
      if (container.running) await container.destroy();
      await storage?.delete("encoding");
    }
  }
}
