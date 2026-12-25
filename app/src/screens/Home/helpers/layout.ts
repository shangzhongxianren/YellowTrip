import type { Card } from "@yellow-trip/contract/schemas";
// Virtualize small masonry groups so their heights follow text scaling.
export function blocks(posts: Card[], single: boolean) {
  const result: {
    key: string;
    left: Card;
    right?: Card;
    belowLeft?: Card;
    belowRight?: Card;
  }[] = [];
  for (let i = 0; i < posts.length; i += single ? 1 : 4) {
    const left = posts[i];
    if (single) {
      result.push({ key: left.id, left });
      continue;
    }
    const right = posts[i + 1],
      firstLeft =
        !right ||
        left.cover.height / left.cover.width <=
          right.cover.height / right.cover.width;
    result.push({
      key: left.id,
      left,
      right,
      belowLeft: posts[i + (firstLeft ? 2 : 3)],
      belowRight: posts[i + (firstLeft ? 3 : 2)],
    });
  }
  return result;
}
