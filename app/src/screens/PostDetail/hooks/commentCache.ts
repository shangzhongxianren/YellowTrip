import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { Reply } from "@yellow-trip/contract/schemas";

type Page = { items: Reply[]; nextCursor: string | null };
export type Threads = InfiniteData<Page>;

// Update cached copies without reordering a hot list while the user reads it.
export function updateComment(
  cache: QueryClient,
  uid: string,
  postId: string,
  rootId: string | null,
  id: string,
  change: (item: Reply) => Reply,
) {
  const update = (page: Page) =>
    page.items.some((item) => item.id === id)
      ? {
          ...page,
          items: page.items.map((item) =>
            item.id === id ? change(item) : item,
          ),
        }
      : page;
  if (rootId) {
    cache.setQueriesData<Page>(
      {
        queryKey: ["replies", postId, rootId],
        predicate: (q) => q.queryKey[4] === uid,
      },
      (page) => page && update(page),
    );
  } else {
    cache.setQueriesData<Threads>(
      {
        queryKey: ["comments", postId],
        predicate: (q) => q.queryKey[3] === uid,
      },
      (data) => data && { ...data, pages: data.pages.map(update) },
    );
  }
}
