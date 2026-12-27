import type { Card } from "@yellow-trip/contract/schemas";

export function blocks(posts: Card[], single: boolean) {
  const result: { key: string; left: Card; right?: Card }[] = [];
  for (let i = 0; i < posts.length; i += single ? 1 : 2) {
    const left = posts[i];
    result.push({
      key: left.id,
      left,
      right: single ? undefined : posts[i + 1],
    });
  }
  return result;
}
