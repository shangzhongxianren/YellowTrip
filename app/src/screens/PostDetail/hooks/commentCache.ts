import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { Reply } from "@yellow-trip/contract/schemas";

type Thread = Reply & { topReplies?: Reply[] };
type Page = { items: Thread[]; nextCursor: string | null };
export type Threads = InfiniteData<Page>;

// Update cached copies without reordering a hot list while the user reads it.
export function updateComment(
  cache: QueryClient,
  uid: string,
  postId: string,
  rootId: string | null,
  id: string,
  change: (item: Thread) => Thread,
) {
  const update = (page: Page): Page => {
    if (!page.items.some((row) => row.id === id || row.id === rootId))
      return page;
    return {
      ...page,
      items: page.items.map((row) => {
        if (row.id === id) return change(row);
        if (row.id !== rootId || !row.topReplies) return row;
        return {
          ...row,
          topReplies: row.topReplies.map((reply) =>
            reply.id === id ? change(reply) : reply,
          ),
        };
      }),
    };
  };
  if (rootId) {
    cache.setQueriesData<Page>(
      {
        queryKey: ["replies", postId, rootId],
        predicate: (q) => q.queryKey[4] === uid,
      },
      (page) => page && update(page),
    );
  }
  cache.setQueriesData<Threads>(
    {
      queryKey: ["comments", postId],
      predicate: (q) => q.queryKey[3] === uid,
    },
    (data) => data && { ...data, pages: data.pages.map(update) },
  );
}
