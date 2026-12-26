import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import type { Card, Detail } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
type Feed = InfiniteData<{ items: Card[]; nextCursor: string | null }>;
export const postKey = (id: string) => ["post", id];
export function useReaction(id: string, type: "like" | "save") {
  const cache = useQueryClient();
  return useMutation({
    scope: { id: "reaction:" + id },
    mutationFn: (active: boolean) => api.react(id, type, active),
    onMutate: async (active) => {
      await cache.cancelQueries({ queryKey: postKey(id) });
      const before = cache.getQueriesData<Detail>({ queryKey: postKey(id) });
      const update = (p: Card) => ({
        ...p,
        viewer: { ...p.viewer, liked: active },
        likeCount: p.likeCount + Number(active) - Number(p.viewer.liked),
      });
      const feeds = cache.getQueriesData<Feed>({ queryKey: ["feed"] });
      if (type === "like")
        cache.setQueriesData<Feed>(
          { queryKey: ["feed"] },
          (old) =>
            old && {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.map((p) => (p.id === id ? update(p) : p)),
              })),
            },
        );
      for (const [key, detail] of before) {
        if (!detail) continue;
        cache.setQueryData(
          key,
          type === "like"
            ? update(detail)
            : {
                ...detail,
                saveCount:
                  detail.saveCount +
                  Number(active) -
                  Number(detail.viewer.saved),
                viewer: { ...detail.viewer, saved: active },
              },
        );
      }
      return { before, feeds };
    },
    onError: (_, __, ctx) => {
      ctx?.before.forEach(([key, data]) => cache.setQueryData(key, data));
      ctx?.feeds.forEach(([key, data]) => cache.setQueryData(key, data));
    },
    onSettled: () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: postKey(id) }),
        cache.invalidateQueries({ queryKey: ["person"] }),
        cache.invalidateQueries({ queryKey: ["shop"] }),
        cache.invalidateQueries({ queryKey: ["feed"] }),
        cache.invalidateQueries({ queryKey: ["saved"] }),
      ]),
  });
}
