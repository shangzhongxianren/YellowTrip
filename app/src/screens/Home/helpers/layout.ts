import type { Card } from "@yellow-trip/contract/schemas";

export const gap = 12;
export const feedCard = {
  radius: 24,
  coverRadius: 18,
  titleInset: { marginHorizontal: 11, marginTop: 12 },
  footerHeight: 48,
} as const;
export const blockSize = 4;
type Column = { top: number; posts: Card[] };
type Block = { key: string; columns: Column[]; height: number };

// A partial set of native measurements must never place later cards
// with guessed heights. Only append the contiguous, measured prefix.
export function measuredFeed(
  posts: Card[],
  heights: ReadonlyMap<string, number>,
  single: boolean,
) {
  const missing = single
    ? []
    : [
        ...new Set(
          posts.filter((p) => !heights.has(p.title)).map((p) => p.title),
        ),
      ];
  const end = missing.length
    ? posts.findIndex((p) => !heights.has(p.title))
    : posts.length;
  return { missing, rows: blocks(posts.slice(0, end), single, heights) };
}

// Each virtual block starts at the previous block's tallest edge.
// Carry the shorter column's remaining space across pagination boundaries.
export function blocks(
  posts: Card[],
  single: boolean,
  heights: ReadonlyMap<string, number>,
) {
  const result: Block[] = [];
  const bottoms = single ? [0] : [0, 0];
  const size = single ? 1 : blockSize;
  for (let i = 0; i < posts.length; i += size) {
    const edge = Math.max(...bottoms);
    const columns: Column[] = bottoms.map((bottom) => ({
      top: bottom - edge,
      posts: [],
    }));
    for (const post of posts.slice(i, i + size)) {
      const column = !single && bottoms[1] < bottoms[0] ? 1 : 0;
      columns[column].posts.push(post);
      bottoms[column] += (heights.get(post.title) ?? 0) + gap;
    }
    result.push({
      key: posts[i].id,
      columns,
      height: Math.max(...bottoms) - edge,
    });
  }
  return result;
}

// The search bar overlays a fixed viewport. Clamp both ends so elastic
// overscroll or a shrinking content range cannot become a direction change.
export function scrollIntent(
  state: { hidden: boolean; anchor: number; focused: boolean },
  offset: number,
  max: number,
  height: number,
) {
  const y = Math.max(0, Math.min(max, offset));
  if (y <= 1 || state.focused) return { hidden: false, anchor: y };
  if (state.hidden) {
    const anchor = Math.min(max, Math.max(state.anchor, y));
    return anchor - y >= 28
      ? { hidden: false, anchor: y }
      : { hidden: true, anchor };
  }
  const anchor = Math.min(state.anchor, y);
  return y - anchor >= 48 && y >= height && max > height + 1
    ? { hidden: true, anchor: y }
    : { hidden: false, anchor };
}
