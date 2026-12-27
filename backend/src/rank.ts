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

export type Area = "city" | "country" | "foreign" | "global";
const pools = { city: 0, country: 1, foreign: 2, global: 0 };
export function score(p: Feature, area: Area = "city", now = Date.now()) {
  const q = quality(p.validLikes, p.views);
  const distance =
    area === "city"
      ? 16 + (p.distanceM == null ? 0 : 9 / (1 + p.distanceM / 3000))
      : area === "country"
        ? 8
        : 0;
  const fresh = p.publishedAt
    ? 4 * 2 ** (-Math.max(0, now - Date.parse(p.publishedAt)) / 259200000)
    : 0;
  const paid = p.tier ? { basic: 36, priority: 48, premium: 60 }[p.tier] : 0;
  const parts = {
    distance,
    quality: 8 * q,
    fresh,
    interest: 2 * p.interest,
    editorial: p.weight / 1000,
    paid,
  };
  const natural = Math.round(
    (distance + parts.quality + fresh + parts.interest + parts.editorial) *
      10000,
  );
  return { natural, total: natural + paid * 10000, parts };
}
export type Entry = {
  id: string;
  shopId: string | null;
  publishedAt: string;
  natural: number;
  total: number;
  campaignId: string | null;
  area: Area;
  distance: number;
  quality: number;
};
export type History = {
  index: number;
  paid: number[];
  shops: Record<string, number>;
  rare: boolean;
};
export function initialHistory(rare = false): History {
  return { index: 0, paid: [], shops: {}, rare };
}
function tie(a: Entry, b: Entry) {
  return (
    b.distance - a.distance ||
    b.quality - a.quality ||
    Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}
export function organic(a: Entry, b: Entry) {
  return pools[a.area] - pools[b.area] || b.natural - a.natural || tie(a, b);
}
function paidOrder(a: Entry, b: Entry) {
  return b.total - a.total || tie(a, b);
}
export function pick(items: Entry[], history: History) {
  const reserve = history.rare && history.index === 11;
  const first = items.reduce((a, b) => (organic(a, b) <= 0 ? a : b));
  if (reserve) {
    const rare = items.filter((x) => x.area === "foreign").sort(organic)[0];
    if (rare) return { item: rare, promoted: false };
  }
  const recent = history.paid.filter((i) => history.index - i < 5);
  if (recent.length >= 2 || recent.at(-1) === history.index - 1)
    return { item: first, promoted: false };
  let best: Entry | undefined;
  for (const b of items) {
    if (
      !b.shopId ||
      !b.campaignId ||
      b.total <= b.natural ||
      b.total <= first.natural ||
      (Object.hasOwn(history.shops, b.shopId) &&
        history.index - history.shops[b.shopId] < 6)
    )
      continue;
    if (!best || paidOrder(b, best) < 0) best = b;
  }
  return best && best.id !== first.id
    ? { item: best, promoted: true }
    : { item: first, promoted: false };
}
export function record(history: History, item: Entry, promoted: boolean) {
  if (item.area === "foreign") history.rare = false;
  if (promoted) {
    history.paid = [...history.paid.slice(-1), history.index];
    history.shops = { ...history.shops, [item.shopId!]: history.index };
  }
  history.index++;
  for (const [shop, i] of Object.entries(history.shops))
    if (history.index - i >= 6) delete history.shops[shop];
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
