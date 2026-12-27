import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pick,
  score,
  quote,
  quality,
  record,
  initialHistory,
  organic,
  type Entry,
} from "./rank.ts";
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
test("V2 cold start, local distance, real likes and freshness", () => {
  const now = Date.parse(post.publishedAt);
  const blank = {
    ...post,
    views: 0,
    validLikes: 0,
    distanceM: null,
    tier: null,
  };
  const organic = score(blank, "city", now);
  for (const [tier, boost] of [
    ["basic", 36],
    ["priority", 48],
    ["premium", 60],
  ] as const)
    assert.equal(
      score({ ...blank, tier }, "city", now).total - organic.total,
      boost * 10000,
    );
  assert.equal(quality(0, 0), 0.1);
  assert.equal(quality(3, 2), quality(2, 2));
  assert.equal(
    organic.total - score(blank, "city", now + 72 * 3600000).total,
    20000,
  );
  for (const [km, points] of [
    [0, 25],
    [1.5, 22],
    [3, 20.5],
    [6, 19],
  ] as const)
    assert.equal(
      score({ ...blank, distanceM: km * 1000 }, "city", now).parts.distance,
      points,
    );
  assert.equal(organic.parts.distance, 16);
  assert.equal(score(blank, "country").parts.distance, 8);
  assert.equal(score(blank, "foreign").parts.distance, 0);
  assert.equal(score(blank, "global").parts.distance, 0);
  assert.equal(
    score(
      {
        ...post,
        views: 200,
        validLikes: 200,
        distanceM: 0,
        interest: 1,
        weight: 1000,
        tier: "premium",
      },
      "city",
      now,
    ).total,
    1000000,
  );
});
function entry(
  id: string,
  natural: number,
  paid = 0,
  area: Entry["area"] = "city",
  shopId = id,
): Entry {
  return {
    id,
    shopId,
    publishedAt: post.publishedAt,
    natural,
    total: natural + paid,
    campaignId: paid ? id : null,
    area,
    distance: 0,
    quality: 0,
  };
}
function run(items: Entry[], rare = false) {
  const history = initialHistory(rare),
    out = [];
  while (items.length) {
    const { item, promoted } = pick(items, history);
    out.push({ id: item.id, shopId: item.shopId, promoted });
    record(history, item, promoted);
    items.splice(items.indexOf(item), 1);
  }
  return out;
}
test("PRD example and natural winners are free", () => {
  const out = run([
    entry("B", 30, 48),
    entry("D", 10, 0, "foreign"),
    entry("C", 37),
    entry("A", 24, 60),
  ]);
  assert.deepEqual(
    out.map((x) => [x.id, x.promoted]),
    [
      ["A", true],
      ["C", false],
      ["B", false],
      ["D", false],
    ],
  );
  assert.equal(
    pick([entry("a", 40), entry("b", 4, 36)], initialHistory()).promoted,
    false,
  );
});
test("rare foreign slot, tiers and deterministic tie breaks", () => {
  const locals = Array.from({ length: 30 }, (_, i) => entry("l" + i, 20));
  const extra = entry("other", 35, 0, "foreign");
  assert.equal(run([...locals, extra], true)[11].id, "other");
  assert.equal(run([...locals, extra], false).at(-1)?.id, "other");
  assert.deepEqual(
    [extra, entry("b", 1), entry("a", 1), entry("country", 40, 0, "country")]
      .sort(organic)
      .map((x) => x.id),
    ["a", "b", "country", "other"],
  );
  assert.equal(run([extra], true).length, 1);
});
test("rolling caps across pages and no starvation", () => {
  const rows = Array.from({ length: 90 }, (_, i) =>
    entry("p" + i, i % 20, 60, "city", "s" + (i % 4)),
  );
  const out = run([
    ...rows,
    ...Array.from({ length: 40 }, (_, i) => entry("n" + i, 40)),
  ]);
  assert.equal(new Set(out.map((x) => x.id)).size, 130);
  assert.ok(out.filter((x) => x.promoted).length >= 12);
  out.forEach((item, i) => {
    if (!item.promoted) return;
    assert.ok(!out[i - 1]?.promoted);
    assert.ok(out.slice(i, i + 5).filter((x) => x.promoted).length <= 2);
    assert.ok(
      !out
        .slice(i + 1, i + 6)
        .some((x) => x.promoted && x.shopId === item.shopId),
    );
  });
});
test("campaign prices are integer minor units", () => {
  const p = { id: "x", shopId: "x", postId: "a", tier: "priority" as const };
  assert.equal(quote({ ...p, mode: "time", quantity: 24 })?.cost, 14400);
  assert.equal(quote({ ...p, mode: "impression", quantity: 1000 })?.cost, 5000);
  assert.equal(quote({ ...p, mode: "time", quantity: 1 }), null);
});
