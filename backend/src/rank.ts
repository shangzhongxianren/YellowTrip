import type { Promotion } from "@yellow-trip/contract/schemas";
export type Feature = {
  id: string;
  shopId: string | null;
  publishedAt: string | null;
  views: number;
  validLikes: number;
  distanceM: number | null;
  interest: number;
  weight: number;
  tier: Promotion["tier"] | null;
};
export function quality(likes: number, views: number) {
  return (
    0.6 * Math.min(1, Math.log1p(Math.min(likes, views)) / Math.log(201)) +
    0.4 * Math.min(1, (Math.min(likes, views) + 2) / (views + 100) / 0.08)
  );
}
export function score(p: Feature, nearby = false, now = Date.now()) {
  const q = quality(p.validLikes, p.views);
  const d = p.distanceM === null ? 0.5 : 1 / (1 + p.distanceM / 3000);
  const f = p.publishedAt
    ? 2 ** (-Math.max(0, now - Date.parse(p.publishedAt)) / 259200000)
    : 0;
  const promotion =
    p.tier && q >= 0.35 && p.views >= 100
      ? { basic: 0.4, priority: 0.7, premium: 1 }[p.tier]
      : 0;
  const base =
    (nearby ? 20 : 25) * q +
    (nearby ? 30 : 15) * d +
    10 * f +
    10 * p.interest +
    (nearby ? 0 : (5 * p.weight) / 1000);
  return {
    natural: Math.round(base * 10000),
    total: Math.round((base + (nearby ? 30 : 35) * promotion) * 10000),
  };
}
export type Entry = {
  id: string;
  shopId: string | null;
  publishedAt: string;
  natural: number;
  total: number;
  campaignId: string | null;
};
export type History = {
  index: number;
  last: number;
  shops: Record<string, number>;
};
export function pick(items: Entry[], history: History) {
  const tie = (a: Entry, b: Entry) =>
    Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
    a.id.localeCompare(b.id);
  const first = items.reduce((a, b) =>
    b.natural > a.natural || (b.natural === a.natural && tie(b, a) < 0) ? b : a,
  );
  if (history.index - history.last < 5) return { item: first, promoted: false };
  const eligible = items.filter(
    (b) =>
      b.campaignId &&
      b.shopId &&
      b.total > b.natural &&
      history.index - (history.shops[b.shopId] ?? -10) >= 10 &&
      b.total > first.natural,
  );
  eligible.sort((a, b) => b.total - a.total || tie(a, b));
  return eligible[0] && eligible[0].id !== first.id
    ? { item: eligible[0], promoted: true }
    : { item: first, promoted: false };
}
export function quote(c: Promotion) {
  const timed = c.mode === "time";
  if (
    !(timed ? [6, 24, 72, 168] : [1000, 5000, 10000, 50000]).includes(
      c.quantity,
    )
  )
    return null;
  const unit = timed
    ? { basic: 5, priority: 10, premium: 20 }[c.tier]
    : { basic: 2, priority: 5, premium: 10 }[c.tier];
  const units = timed ? c.quantity * 60 : c.quantity;
  return { units, unit, cost: units * unit };
}
