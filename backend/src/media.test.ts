import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { duration } from "./media.ts";
import { ApiFailure } from "./http.ts";

function atom(name: string, body: Buffer, wide = false) {
  const header = Buffer.alloc(wide ? 16 : 8);
  header.writeUInt32BE(wide ? 1 : body.length + 8);
  header.write(name, 4);
  if (wide) header.writeBigUInt64BE(BigInt(body.length + 16), 8);
  return Buffer.concat([header, body]);
}
function movie(version: number, ticks: bigint, scale = 1000) {
  const bytes = Buffer.alloc(32);
  bytes[0] = version;
  bytes.writeUInt32BE(scale, version ? 20 : 12);
  if (version) bytes.writeBigUInt64BE(ticks, 24);
  else bytes.writeUInt32BE(Number(ticks), 16);
  return atom("moov", atom("mvhd", bytes), true);
}
const invalid = (e: unknown) =>
  e instanceof ApiFailure && e.status === 400 && e.code === "MEDIA";

test("MP4 v0/v1 accept exactly 15 minutes and reject one extra tick", async () => {
  for (const version of [0, 1]) {
    assert.equal(await duration(new Blob([movie(version, 900000n)])), 900000);
    await assert.rejects(
      duration(new Blob([movie(version, 900001n)])),
      invalid,
    );
    await assert.rejects(
      duration(new Blob([movie(version, 1000n, 0)])),
      invalid,
    );
  }
});

test("MP4 can skip video data before metadata and never read the complete file", async (t) => {
  const file = new Blob([
    atom("mdat", Buffer.alloc(1024 * 1024)),
    movie(1, 24000n),
  ]);
  const read = t.mock.method(file, "arrayBuffer", () => {
    throw Error("whole file read");
  });
  assert.equal(await duration(file), 24000);
  assert.equal(read.mock.callCount(), 0);
  const sample = readFileSync(
    new URL("../../admin/public/sample.mp4", import.meta.url),
  );
  assert.equal(await duration(new Blob([sample])), 24000);
});

test("truncated, missing or malformed MP4 headers return a media error", async () => {
  for (const bytes of [
    Buffer.alloc(0),
    Buffer.from([0, 0, 0, 1, 109, 111, 111, 118]),
    movie(1, 1n).subarray(0, 25),
    movie(2, 100n),
    atom("moov", atom("mvhd", Buffer.alloc(7))),
    atom("free", Buffer.alloc(10)),
  ]) {
    await assert.rejects(duration(new Blob([bytes])), invalid);
  }
});
