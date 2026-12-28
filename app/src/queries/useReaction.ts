import {
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import type { Card, Detail } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { useAuthStore } from "../auth/store";

type Page = { items: Card[] };
export const postKey = (id: string) => ["post", id];

export function useLike(id: string) {
  const cache = useQueryClient();
  const uid = useAuthStore((s) => s.session?.userId);
  const mutationKey = ["like", uid, id];
  // Keep confirmed data in the cache. All screens display the last queued
  // intent until it settles, so a failure never restores an entire feed.
  const pending = useMutationState({
    filters: { mutationKey, exact: true, status: "pending" },
    select: (m) => m.state.variables as boolean,
  });
  const mutation = useMutation({
    mutationKey,
    scope: { id: "reaction:" + id },
    mutationFn: (active: boolean) => api.react(id, "like", active),
    onSuccess: ({ active, count }) => {
      if (useAuthStore.getState().session?.userId !== uid) return;
      const update = <T extends Card>(p: T) =>
        p.id === id
          ? { ...p, viewer: { ...p.viewer, liked: active }, likeCount: count }
          : p;
      const updatePage = (page: Page) =>
        page.items.some((p) => p.id === id)
          ? { ...page, items: page.items.map(update) }
          : page;
      cache.setQueriesData<Detail>(
        { queryKey: postKey(id), predicate: (q) => q.queryKey[3] === uid },
        (old) => old && update(old),
      );
      cache.setQueriesData<InfiniteData<Page>>(
        { queryKey: ["feed"], predicate: (q) => q.queryKey.at(-1) === uid },
        (old) => old && { ...old, pages: old.pages.map(updatePage) },
      );
      cache.setQueriesData<InfiniteData<Page>>(
        { queryKey: ["saved", uid] },
        (old) => old && { ...old, pages: old.pages.map(updatePage) },
      );
      for (const key of ["person", "shop"])
        void cache.invalidateQueries({ queryKey: [key] });
    },
  });
  return { mutate: mutation.mutate, active: pending.at(-1) };
}

export function optimisticLike<T extends Card>(post: T, active?: boolean): T {
  if (active === undefined || active === post.viewer.liked) return post;
  return {
    ...post,
    viewer: { ...post.viewer, liked: active },
    likeCount: Math.max(0, post.likeCount + (active ? 1 : -1)),
  };
}

export function useSave(id: string) {
  const cache = useQueryClient();
  const uid = useAuthStore((s) => s.session?.userId);
  return useMutation({
    scope: { id: "reaction:" + id },
    mutationFn: (active: boolean) => api.react(id, "save", active),
    onSuccess: ({ active, count }) => {
      cache.setQueriesData<Detail>(
        { queryKey: postKey(id), predicate: (q) => q.queryKey[3] === uid },
        (old) =>
          old && {
            ...old,
            saveCount: count,
            viewer: { ...old.viewer, saved: active },
          },
      );
      for (const key of ["person", "shop", "feed", "saved"])
        void cache.invalidateQueries({ queryKey: [key] });
    },
  });
}
