import React, { useState } from "react";
import {
  useInfiniteQuery,
  useQueries,
  useQueryClient,
} from "@tanstack/react-query";
import { usePortal } from "react-native-promise-portal";
import type { Reply } from "@yellow-trip/contract/schemas";
import { api } from "../../../api/client";
import { useAuthStore } from "../../../auth/store";
import { updateComment, type Threads } from "./commentCache";
import { Composer } from "../components/Composer";
import { postKey } from "../../../queries/useReaction";

export function useComments(id: string, uid?: string, enabled = true) {
  const cache = useQueryClient(),
    portal = usePortal();
  const [cursors, setCursors] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<"hot" | "latest">("hot");
  const roots = useInfiniteQuery({
    enabled,
    queryKey: ["comments", id, sort, uid],
    queryFn: ({ pageParam }) => api.comments(id, sort, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (p) => p.nextCursor ?? undefined,
    placeholderData: (previous, query) =>
      query?.queryKey[1] === id && query.queryKey[3] === uid
        ? previous
        : undefined,
  });
  const parents = enabled
    ? (roots.data?.pages.flatMap((page) => page.items) ?? [])
    : [];
  const requests = parents
    .filter((root) => root.replyCount > 0)
    .flatMap((root) =>
      (cursors[root.id] ?? []).map((cursor) => ({
        rootId: root.id,
        cursor,
      })),
    );
  const pages = useQueries({
    queries: requests.map(({ rootId, cursor }) => ({
      queryKey: ["replies", id, rootId, cursor, uid],
      queryFn: () => api.replies(rootId, cursor),
    })),
  });
  type Footer = {
    id: string;
    kind: "footer";
    loading: boolean;
    error: boolean;
    more: boolean;
    collapse?: () => void;
    load: () => void;
  };
  const rows: (Reply | Footer)[] = [];
  let index = 0;
  for (const root of parents) {
    rows.push(root);
    if (!root.replyCount) continue;
    const preview = root.topReplies ?? [];
    rows.push(...preview);
    const seen = new Set(preview.map((reply) => reply.id));
    const extra = cursors[root.id] ?? [];
    const group = pages.slice(index, index + extra.length);
    index += group.length;
    for (const page of group) {
      for (const reply of page.data?.items ?? []) {
        if (!seen.has(reply.id)) rows.push(reply);
        seen.add(reply.id);
      }
    }
    const last = group[group.length - 1];
    const next = last
      ? last.data?.nextCursor
      : root.replyCount > preview.length
        ? String(preview.length)
        : undefined;
    if (next || extra.length) {
      rows.push({
        kind: "footer",
        id: "more:" + root.id,
        loading: last?.isLoading ?? false,
        error: last?.isLoadingError ?? false,
        more: !!next,
        collapse: extra.length
          ? () => setCursors((old) => ({ ...old, [root.id]: [] }))
          : undefined,
        load: () => {
          if (last?.isFetching) return;
          if (last?.isLoadingError) {
            void last.refetch();
            return;
          }
          if (next)
            setCursors((old) => {
              const current = old[root.id] ?? [];
              return current.includes(next)
                ? old
                : { ...old, [root.id]: [...current, next] };
            });
        },
      });
    }
  }
  async function compose(target?: Reply) {
    const result = await portal
      .showWithOverlay<Awaited<ReturnType<typeof api.send>> | null>({
        overlay: { orientation: "centerBottom" },
        component: ({ close }) => (
          <Composer id={id} target={target} close={close} />
        ),
      })
      .catch(() => null);
    if (!result) return;
    const root = result.comment.rootId;
    const user = useAuthStore.getState().session?.userId;
    if (!user) return;
    if (root) {
      updateComment(cache, user, id, null, root, (old) => ({
        ...old,
        replyCount: result.rootReplyCount ?? old.replyCount + 1,
        topReplies: [
          result.comment,
          ...(old.topReplies ?? []).filter((r) => r.id !== result.comment.id),
        ]
          .sort(
            (a, b) =>
              b.likeCount - a.likeCount ||
              b.createdAt.localeCompare(a.createdAt) ||
              a.id.localeCompare(b.id),
          )
          .slice(0, 3),
      }));
    } else {
      const key = ["comments", id, "latest", user];
      cache.setQueryData<Threads>(key, (data) => {
        if (!data) return;
        const [first, ...rest] = data.pages;
        if (!first || first.items.some((row) => row.id === result.comment.id))
          return data;
        return {
          ...data,
          pages: [
            { ...first, items: [result.comment, ...first.items] },
            ...rest,
          ],
        };
      });
      setSort("latest");
    }
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["comments", id] }),
      root && cache.invalidateQueries({ queryKey: ["replies", id, root] }),
      cache.invalidateQueries({ queryKey: postKey(id) }),
      cache.invalidateQueries({ queryKey: ["person"] }),
      cache.invalidateQueries({ queryKey: ["shop"] }),
    ]);
    return result.comment;
  }
  return {
    roots,
    rows,
    compose,
    sort,
    changeSort: () => setSort((s) => (s === "hot" ? "latest" : "hot")),
  };
}
