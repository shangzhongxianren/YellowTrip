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
export async function transcode(bucket, job, call) {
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
  let response;
  const deadline = Date.now() + 720000;
  do {
    await wait(3000);
    if (Date.now() > deadline) throw Error("Encode timeout");
    response = await call("result");
  } while (response.status === 202);
  if (!response.ok) throw Error("Encode failed");
  const result = await response.json();
  result.prefix = "hls/" + job.id + "/" + crypto.randomUUID();
  const pending = [];
  const poster = "trip-media/" + job.id + ".v1.poster.jpg";
  if (!(await bucket.head(poster))) pending.push(["poster.jpg", poster]);
  for (const tier of ["low", "high"]) {
    const { durations, key } = result[tier];
    if (
      !/^[0-9a-f]{32}$/.test(key) ||
      !Array.isArray(durations) ||
      !durations.length ||
      durations.some((n) => !(n > 0 && n <= 4))
    )
      throw Error("Invalid rendition");
    durations.forEach((_, i) => {
      const file = tier + "/" + i + ".ts";
      pending.push([file, result.prefix + "/" + file]);
    });
  }
  // Bound concurrent container streams and R2 uploads.
  async function upload() {
    while (pending.length) {
      const [name, target] = pending.shift();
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
  }
  await Promise.all([upload(), upload(), upload()]);
  return result;
}
