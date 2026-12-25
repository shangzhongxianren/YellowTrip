import assert from "node:assert/strict";
import { test } from "node:test";
import { pick, score, quote, quality } from "./rank.ts";
const post = {
  id: "a",
  shopId: "cafe",
  publishedAt: "2026-01-01T00:00:00Z",
  views: 1200,
  validLikes: 60,
  distanceM: 1000,
  interest: 0.7,
  weight: 0,
  tier: "priority" as const,
};
test("V1.1 weights, eligibility, freshness and distance", () => {
  const now = Date.parse(post.publishedAt);
  const organic = score({ ...post, tier: null }, false, now);
  assert.equal(score(post, false, now).total - organic.total, 245000);
  assert.equal(
    score(post, true, now).total - score(post, true, now).natural,
    210000,
  );
  assert.equal(
    score({ ...post, views: 99 }).total,
    score({ ...post, views: 99 }).natural,
  );
  assert.equal(quality(0, 0), 0.1);
  assert.equal(
    organic.total -
      score({ ...post, tier: null }, false, now + 72 * 3600000).total,
    50000,
  );
  assert.equal(
    score({ ...post, distanceM: 0 }, true, now).total -
      score({ ...post, distanceM: 3000 }, true, now).total,
    150000,
  );
});
test("natural winners are free and paid slots respect both rolling caps", () => {
  const a = { ...post, natural: 50, total: 99, campaignId: "a" },
    b = { ...a, id: "b", natural: 40, total: 65, campaignId: "b" };
  assert.deepEqual(pick([b, a], { index: 0, last: -5, shops: {} }), {
    item: a,
    promoted: false,
  });
  const organic = { ...a, total: a.natural, campaignId: null };
  for (const [index, promoted] of [
    [0, true],
    [4, false],
    [5, false],
    [10, true],
  ] as const) {
    const result = pick([b, organic], {
      index,
      last: index === 0 ? -5 : 0,
      shops: index ? { cafe: 0 } : {},
    });
    assert.equal(result.promoted, promoted);
    assert.equal(result.item.id, promoted ? "b" : "a");
  }
  assert.equal(pick([a], { index: 0, last: -5, shops: {} }).promoted, false);
});
test("campaign prices are integer minor units", () => {
  const p = { id: "x", shopId: "x", postId: "a", tier: "priority" as const };
  assert.equal(quote({ ...p, mode: "time", quantity: 24 })?.cost, 14400);
  assert.equal(quote({ ...p, mode: "impression", quantity: 1000 })?.cost, 5000);
  assert.equal(quote({ ...p, mode: "time", quantity: 1 }), null);
});
