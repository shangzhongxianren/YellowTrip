import { Buffer } from "node:buffer";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retry only idempotent reads and writes. A partial source PUT must never
// be replayed into an encoder that may have advanced its input offset.
async function retry(fn) {
  for (let n = 0; ; n++) {
    try {
      return await fn();
    } catch (error) {
      if (n === 2) throw error;
      await wait(300 * 2 ** n);
    }
  }
}

export async function openSource(bucket, job, first = 0, stop = job.chunks) {
  const secrets = job.source_key.startsWith("[")
    ? JSON.parse(job.source_key)
    : null;
  async function load(index) {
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
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        await part.arrayBuffer(),
      ),
    );
  }
  // Two 4 MiB reads overlap network latency without buffering the whole input.
  let next = first;
  const queue = [];
  return new ReadableStream({
    async pull(controller) {
      while (queue.length < 2 && next < stop) {
        const index = next++;
        queue.push(
          retry(() => load(index)).then(
            (bytes) => ({ bytes }),
            (error) => ({ error }),
          ),
        );
      }
      const part = await queue.shift();
      if (part.error) throw part.error;
      controller.enqueue(part.bytes);
      if (!queue.length && next === stop) controller.close();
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
    // Send at most 64 MiB per container request. Persist only the part
    // number between invocations, never source keys or decrypted bytes.
    const batchStart = checkpoint?.input ?? 0;
    for (let first = batchStart; first < job.chunks;) {
      const stop = Math.min(first + 16, job.chunks);
      const input = await call("source", {
        method: "PUT",
        headers: {
          "x-offset": String(first * 4194304),
          "x-more": stop < job.chunks ? "1" : "0",
        },
        body: await openSource(bucket, job, first, stop),
      });
      if (!input.ok) throw Error("Source upload");
      first = stop;
      if (
        checkpoint &&
        first < job.chunks &&
        (first - batchStart >= 64 || Date.now() >= deadline - 60000)
      ) {
        checkpoint.input = first;
        checkpoint.progress = {
          percent: Math.floor((100 * first) / job.chunks),
          stage: "source",
        };
        return null;
      }
    }
    if (
      (
        await call("encode", {
          method: "POST",
          headers: {
            "x-mark": encodeURIComponent(job.watermark),
            "x-stream": checkpoint ? "1" : "0",
          },
        })
      ).status !== 202
    )
      throw Error("Encoder rejected");
    if (checkpoint) {
      checkpoint.started = true;
      delete checkpoint.input;
      delete checkpoint.progress;
      return null;
    }
  }
  const poster = "trip-media/" + job.id + ".v1.poster.jpg";
  const prefix =
    checkpoint?.prefix ?? "hls/" + job.id + "/" + crypto.randomUUID();
  let response;
  do {
    if (!checkpoint) await wait(3000);
    if (Date.now() > deadline) throw Error("Encode timeout");
    response = await retry(async () => {
      const res = await call("result", {
        headers: { "x-saved": String(checkpoint?.cursor ?? 0) },
      });
      if (res.status >= 500) throw Error("Encoder unavailable");
      return res;
    });
    if (checkpoint && response.status === 202) {
      checkpoint.progress = JSON.parse(
        response.headers.get("x-progress") ?? "null",
      );
      if (checkpoint.progress && !checkpoint.poster) {
        if (!(await bucket.head(poster))) await transfer("poster.jpg", poster);
        checkpoint.poster = true;
      }
      const counts = JSON.parse(response.headers.get("x-segments") ?? "{}");
      const pending = [];
      for (const tier of ["low", "high", "fhd"]) {
        for (let i = 0; i < (counts[tier] ?? 0); i++)
          pending.push(tier + "/" + i + ".ts");
      }
      if (pending.length) await sendSegments(pending);
      return null;
    }
  } while (response.status === 202);
  if (!response.ok) throw Error("Encode failed");
  const result = await response.json();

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
    durations.forEach((_, i) => pending.push(tier + "/" + i + ".ts"));
  }
  // Bound concurrent container streams and R2 uploads.
  async function transfer(name, target) {
    return retry(async () => {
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
    });
  }
  if (!(await sendSegments(pending))) {
    checkpoint.progress = {
      percent: Math.floor((100 * checkpoint.cursor) / pending.length),
    };
    return null;
  }
  return { ...result, prefix };

  async function sendSegments(pending) {
    // Older containers send complete tiers in order. New ones finish one
    // group across all tiers at a time, preserving an append-only cursor.
    if (response.headers.get("x-layout") === "interleaved") {
      const index = (name) => Number(name.slice(name.indexOf("/") + 1, -3));
      pending.sort((a, b) => index(a) - index(b));
    }
    let cursor = checkpoint?.cursor ?? 0;
    if (cursor > pending.length) throw Error("Missing closed segments");
    const end = checkpoint
      ? Math.min(cursor + 120, pending.length)
      : pending.length;
    async function upload() {
      while (cursor < end && (!checkpoint || Date.now() < deadline)) {
        const name = pending[cursor++];
        await transfer(name, prefix + "/" + name);
      }
    }
    await Promise.all([upload(), upload(), upload(), upload()]);
    if (checkpoint) {
      checkpoint.cursor = cursor;
      checkpoint.prefix = prefix;
      checkpoint.more = cursor < pending.length;
    }
    return cursor === pending.length;
  }
}
