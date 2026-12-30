import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { partReader } from "./videoParts.ts";
import { bannerSize } from "./banner.ts";
import { duration } from "./media.ts";
import { ApiFailure } from "./http.ts";

test("banners require a complete 1200 by 360 JPEG frame", () => {
  for (const slot of ["home", "mine"]) {
    const file = readFileSync(
      new URL("../../admin/public/banner-" + slot + "-v1.jpg", import.meta.url),
    );
    assert.ok(bannerSize(Uint8Array.from(file).buffer));
    assert.ok(!bannerSize(Uint8Array.from(file.subarray(0, 32)).buffer));
  }
  assert.ok(
    !bannerSize(
      Uint8Array.from(
        readFileSync(
          new URL("../../admin/public/sample.v1.poster.jpg", import.meta.url),
        ),
      ).buffer,
    ),
  );
});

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

test("MP4 v0/v1 accept long admin videos and reject invalid or overflowing timestamps", async () => {
  for (const version of [0, 1]) {
    assert.equal(await duration(new Blob([movie(version, 900000n)])), 900000);
    assert.equal(await duration(new Blob([movie(version, 3600001n)])), 3600001);
    await assert.rejects(
      duration(new Blob([movie(version, 2147483648n)])),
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

test("Read a 30 minute MP4 when its moov header crosses a part boundary", async () => {
  const chunk = 4194304;
  const file = Buffer.concat([
    atom("free", Buffer.alloc(chunk - 12)),
    movie(0, 1800000n),
  ]);
  const parts = partReader(
    file.length,
    async (i) =>
      Uint8Array.from(file.subarray(i * chunk, (i + 1) * chunk)).buffer,
  );
  assert.equal(await duration(parts), 1800000);
});

test("10 GiB MP4 skips a 64-bit mdat and reads only the first and last parts", async () => {
  const chunk = 4194304,
    size = 10 * 1024 ** 3;
  const meta = movie(1, 7200000n);
  const reads: number[] = [];
  const file = partReader(size, async (i) => {
    reads.push(i);
    const bytes = new ArrayBuffer(chunk);
    const view = new DataView(bytes);
    if (i === 0) {
      view.setUint32(0, 1);
      view.setUint32(4, 0x6d646174);
      view.setBigUint64(8, BigInt(size - meta.length));
    } else if (i === 2559) new Uint8Array(bytes).set(meta, chunk - meta.length);
    else assert.fail("unexpected payload read");
    return bytes;
  });
  assert.equal(await duration(file), 7200000);
  assert.deepEqual(reads, [0, 2559]);
});
