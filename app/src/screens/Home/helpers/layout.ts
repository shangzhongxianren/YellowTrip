import type { Card } from "@yellow-trip/contract/schemas";

export const gap = 8;
export const blockSize = 4;
type Column = { top: number; posts: Card[] };
type Block = { key: string; columns: Column[] };

// Each virtual block starts at the previous block's tallest edge.
// Carry the shorter column's remaining space across pagination boundaries.
export function blocks(
  posts: Card[],
  single: boolean,
  heights: ReadonlyMap<string, number>,
  estimate: number,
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
      bottoms[column] += (heights.get(post.id) ?? estimate) + gap;
    }
    result.push({ key: posts[i].id, columns });
  }
  return result;
}
