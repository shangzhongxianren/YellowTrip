// Runs against the isolated Docker image in CI. Only the repository sample is used.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDecipheriv, randomBytes } from "node:crypto";
import { transcode } from "./process.mjs";

const sample = readFileSync(
  new URL("../../admin/public/sample.mp4", import.meta.url),
);
const key = randomBytes(32);
const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, [
  "encrypt",
]);
const sealed = await crypto.subtle.encrypt(
  { name: "AES-GCM", iv: new Uint8Array(12) },
  aes,
  sample,
);
const objects = new Map();
let failOnce = true;
const storage = {
  get: async () => new Response(sealed),
  head: async () => null,
  put: async (name, body) => {
    const bytes = Buffer.from(await new Response(body).arrayBuffer());
    if (name.endsWith(".ts") && failOnce) {
      failOnce = false;
      throw Error("temporary storage failure");
    }
    objects.set(name, bytes);
  },
};
const job = {
  id: crypto.randomUUID(),
  source_key: key.toString("hex"),
  chunks: 1,
  watermark: "YTrip 旅行",
};
const checkpoint = {};
let result;
for (let i = 0; i < 600 && !result; i++) {
  result = await transcode(
    storage,
    job,
    (path, init) =>
      fetch("http://127.0.0.1:18742/" + path, { ...init, duplex: "half" }),
    checkpoint,
  );
  if (!result) await new Promise((resolve) => setTimeout(resolve, 200));
}
assert.ok(result);
assert.ok(result.low.average > 0 && result.high.average > 0);
assert.deepEqual([result.low.width, result.low.height], [640, 360]);
assert.deepEqual([result.high.width, result.high.height], [1280, 720]);
assert.equal(result.fhd, undefined);
assert.equal(result.qhd, undefined);
assert.notEqual(result.low.key, result.high.key);
for (const tier of ["low", "high"]) {
  assert.deepEqual(result[tier].durations, Array(8).fill(3));
  result[tier].durations.forEach((_, i) => {
    const encrypted = objects.get(result.prefix + "/" + tier + "/" + i + ".ts");
    const iv = Buffer.alloc(16);
    iv.writeUInt32BE(i, 12);
    const decipher = createDecipheriv(
      "aes-128-cbc",
      Buffer.from(result[tier].key, "hex"),
      iv,
    );
    const ts = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    assert.equal(ts.length % 188, 0);
    assert.ok(ts.length > 188);
    for (let n = 0; n < ts.length; n += 188) assert.equal(ts[n], 0x47);
  });
}
assert.equal(failOnce, false);
assert.equal(objects.size, 17);
console.log("Verified 16 encrypted MPEG-TS segments and the poster");
