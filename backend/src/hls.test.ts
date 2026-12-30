import { test } from "node:test";
import assert from "node:assert/strict";
import { master, playlist, spliceAt, sign, verified } from "./hls.ts";
import { sealSource } from "./videoUpload.ts";
import { createApp } from "./app.ts";

function track(prefix: string, durations: number[]) {
  return {
    prefix,
    low: { durations, key: "01".repeat(16) },
    high: { durations, key: "02".repeat(16) },
  };
}
test("HLS variants agree at splice boundaries and restore the original AES IV", () => {
  const main = track("movie", [3, 3, 3, 1]),
    ad = track("spot", [3, 1]);
  const cut = spliceAt(main.low.durations, 5);
  assert.equal(cut, 2);
  assert.equal(spliceAt([3], 2), 0);
  assert.equal(spliceAt([3, 3], 6), 0);
  for (const tier of ["low", "high"] as const) {
    assert.ok(master(main).includes(tier + ".m3u8"));
    const list = playlist("https://cdn", tier, main, ad, cut);
    const blocks = list.split("#EXT-X-DISCONTINUITY\n");
    assert.equal(blocks.length, 3);
    assert.equal(list.match(/#EXTINF:/g)?.length, 6);
    assert.ok(blocks[0].includes("movie/" + tier + "/1.ts"));
    assert.ok(
      blocks[1].startsWith(
        '#EXT-X-KEY:METHOD=AES-128,URI="ad-' +
          tier +
          '.key",IV=0x' +
          "0".repeat(32),
      ),
    );
    assert.ok(
      blocks[2].startsWith(
        '#EXT-X-KEY:METHOD=AES-128,URI="main-' +
          tier +
          '.key",IV=0x' +
          "0".repeat(31) +
          "2",
      ),
    );
    assert.ok(blocks[2].includes("movie/" + tier + "/2.ts"));
    assert.ok(!list.includes(main[tier].key));
    assert.ok(!playlist("https://cdn", tier, main).includes("DISCONTINUITY"));
  }
});
test("expired playback, forged splice and anonymous article playback are denied", async () => {
  const data = "a.b.2.1";
  const signature = sign("secret", data);
  assert.ok(verified("secret", data, signature));
  assert.ok(!verified("secret", "a.b.3.1", signature));
  assert.ok(!verified("different", data, signature));
  const app = createApp();
  const expired =
    "/api/v1/hls/" +
    crypto.randomUUID() +
    ".none.0.1." +
    signature +
    "/main-low.key";
  assert.equal((await app.request(expired)).status, 403);
  assert.equal(
    (
      await app.request("/api/v1/playback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: "https://media.example.org/movie.m3u8",
          launch: false,
        }),
      })
    ).status,
    401,
  );
});
test("upload seals every source chunk independently and never writes a plaintext MP4", async () => {
  const bytes = new Uint8Array(4194320).fill(42);
  const parts: ArrayBuffer[] = [];
  const source = await sealSource(
    new Blob([bytes]),
    "test",
    async (name, data) => {
      assert.equal(name, "sealed/test/" + parts.length);
      parts.push(data);
    },
  );
  assert.equal(source.chunks, 2);
  assert.equal(parts[0].byteLength, 4194304 + 16);
  assert.notDeepEqual(parts[0].slice(0, 16), parts[1].slice(0, 16));
  const key = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(Buffer.from(source.secret, "hex")),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const iv = new Uint8Array(12);
  iv[11] = 1;
  assert.deepEqual(
    new Uint8Array(
      await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, parts[1]),
    ),
    bytes.slice(-16),
  );
});

test("Both HLS playlists keep all segments beyond 15 minutes", () => {
  const film = track("film", Array(600).fill(3));
  for (const tier of ["low", "high"] as const) {
    const list = playlist("https://cdn", tier, film);
    assert.equal(list.match(/#EXTINF:/g)?.length, 600);
    assert.ok(list.includes("film/" + tier + "/599.ts"));
  }
});
test("Legacy 2K links stay playable but adaptive selection stops at 1080p", () => {
  const base = track("film", [3, 3, 3]);
  const film = {
    ...base,
    low: { ...base.low, width: 540, height: 960 },
    high: { ...base.high, width: 720, height: 1280 },
    fhd: { ...base.high, width: 1080, height: 1920, bandwidth: 5500000 },
    qhd: { ...base.high, width: 1440, height: 2560, bandwidth: 9600000 },
  };
  const index = master(film);
  assert.equal(index.match(/EXT-X-STREAM-INF/g)?.length, 3);
  assert.doesNotMatch(index, /qhd|1440x2560/);
  assert.match(index, /BANDWIDTH=5500000,RESOLUTION=1080x1920\nfhd.m3u8/);
  const list = playlist("https://cdn", "qhd", film, track("ad", [3]), 1);
  assert.match(list, /ad-high\.key/);
  assert.match(list, /ad\/high\/0.ts/);
  assert.match(list, /film\/qhd\/1.ts/);
  assert.doesNotMatch(master(base), /qhd|fhd|RESOLUTION/);
  assert.doesNotMatch(master({ prefix: "small", low: base.low }), /high.m3u8/);
  assert.throws(() => playlist("https://cdn", "qhd", base));
});

test("Adaptive HLS advertises peak and measured average bandwidth at three resolutions", () => {
  const base = track("film", [3, 3, 3]);
  const index = master({
    ...base,
    low: {
      ...base.low,
      width: 640,
      height: 360,
      bandwidth: 875600,
      average: 620000,
    },
    high: {
      ...base.high,
      width: 1280,
      height: 720,
      bandwidth: 2670800,
      average: 2100000,
    },
    fhd: {
      ...base.high,
      width: 1920,
      height: 1080,
      bandwidth: 5456000,
      average: 4100000,
    },
  });
  assert.equal(index.match(/EXT-X-STREAM-INF/g)?.length, 3);
  assert.match(
    index,
    /BANDWIDTH=875600,AVERAGE-BANDWIDTH=620000,RESOLUTION=640x360\nlow.m3u8/,
  );
  assert.match(
    index,
    /BANDWIDTH=2670800,AVERAGE-BANDWIDTH=2100000,RESOLUTION=1280x720\nhigh.m3u8/,
  );
  assert.match(
    index,
    /BANDWIDTH=5456000,AVERAGE-BANDWIDTH=4100000,RESOLUTION=1920x1080\nfhd.m3u8/,
  );
});
