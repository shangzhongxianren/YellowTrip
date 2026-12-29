import { Buffer } from "node:buffer";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openSource(bucket, job) {
  const secrets = job.source_key.startsWith("[")
    ? JSON.parse(job.source_key)
    : null;
  let index = 0;
  return new ReadableStream({
    async pull(controller) {
      const part = await bucket.get("sealed/" + job.id + "/" + index);
      if (!part) throw Error("Missing source");
      const iv = new Uint8Array(12);
      if (!secrets) iv[11] = index;
      const key = await crypto.subtle.importKey(
        "raw",
        new Uint8Array(
          Buffer.from(secrets ? secrets[index] : job.source_key, "hex"),
        ),
        "AES-GCM",
        false,
        ["decrypt"],
      );
      controller.enqueue(
        new Uint8Array(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv },
            key,
            await part.arrayBuffer(),
          ),
        ),
      );
      if (++index === job.chunks) controller.close();
    },
  });
}
export async function transcode(bucket, job, request, checkpoint) {
  const call = (path, init = {}) =>
    request(path, {
      ...init,
      headers: {
        ...init.headers,
        "x-attempt": job.id + "-" + (job.attempts ?? 0),
      },
    });
  // A scheduled invocation has a finite lifetime. Persist only progress, never keys.
  const deadline = Date.now() + (checkpoint ? 180000 : 720000);
  if (!checkpoint?.started) {
    for (let n = 0; n < 60; n++) {
      if ((await call("ready").catch(() => null))?.ok) break;
      if (n === 59) throw Error("Container startup timeout");
      await wait(500);
    }
    const input = await call("source", {
      method: "PUT",
      body: await openSource(bucket, job),
    });
    if (!input.ok) throw Error("Source upload");
    if (
      (
        await call("encode", {
          method: "POST",
          headers: { "x-mark": encodeURIComponent(job.watermark) },
        })
      ).status !== 202
    )
      throw Error("Encoder rejected");
    if (checkpoint) {
      checkpoint.started = true;
      return null;
    }
  }
  const poster = "trip-media/" + job.id + ".v1.poster.jpg";
  let response;
  do {
    if (!checkpoint) await wait(3000);
    if (Date.now() > deadline) throw Error("Encode timeout");
    response = await call("result");
    if (checkpoint && response.status === 202) {
      checkpoint.progress = JSON.parse(
        response.headers.get("x-progress") ?? "null",
      );
      if (checkpoint.progress && !checkpoint.poster) {
        if (!(await bucket.head(poster))) await transfer("poster.jpg", poster);
        checkpoint.poster = true;
      }
      return null;
    }
  } while (response.status === 202);
  if (!response.ok) throw Error("Encode failed");
  const result = await response.json();
  result.prefix =
    checkpoint?.prefix ?? "hls/" + job.id + "/" + crypto.randomUUID();
  const pending = [];
  if (!(await bucket.head(poster))) await transfer("poster.jpg", poster);
  if (!result.low) throw Error("Missing base rendition");
  for (const tier of ["low", "high", "fhd", "qhd"]) {
    if (!result[tier]) continue;
    const { durations, key } = result[tier];
    if (
      !/^[0-9a-f]{32}$/.test(key) ||
      !Array.isArray(durations) ||
      !durations.length ||
      JSON.stringify(durations) !== JSON.stringify(result.low.durations) ||
      durations.some((n) => !(n > 0 && n <= 4))
    )
      throw Error("Invalid rendition");
    durations.forEach((_, i) => {
      const file = tier + "/" + i + ".ts";
      pending.push([file, result.prefix + "/" + file]);
    });
  }
  // Bound concurrent container streams and R2 uploads.
  async function transfer(name, target) {
    const file = await call(name);
    const size = Number(file.headers.get("content-length"));
    if (file.status !== 200 || !(size >= 16 && size <= 16777216))
      throw Error("Invalid output " + name);
    await bucket.put(target, file.body, {
      httpMetadata: {
        contentType: name.endsWith(".jpg") ? "image/jpeg" : "video/mp2t",
        cacheControl: "public,max-age=31536000,immutable",
      },
    });
  }
  let cursor = checkpoint?.cursor ?? 0;
  const end = checkpoint
    ? Math.min(cursor + 120, pending.length)
    : pending.length;
  async function upload() {
    while (cursor < end && (!checkpoint || Date.now() < deadline)) {
      const [name, target] = pending[cursor++];
      await transfer(name, target);
    }
  }
  await Promise.all([upload(), upload(), upload()]);
  if (checkpoint && cursor < pending.length) {
    checkpoint.progress = {
      percent: Math.floor((100 * cursor) / pending.length),
    };
    checkpoint.cursor = cursor;
    checkpoint.prefix = result.prefix;
    return null;
  }
  return result;
}
