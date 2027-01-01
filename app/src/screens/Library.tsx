import { TextInput } from "../components/TextInput";
import { PullFrame, usePullRefresh } from "../components/PullRefresh";
import { RowSkeleton } from "../components/Skeleton";
import React, { useState } from "react";
import { View, FlatList, Alert } from "react-native";
import { PageHeader, EmptyState } from "../components/AccountUI";
import { Choice } from "../components/Discovery";
import { Bookmark, Clock3, Search, Star, X } from "lucide-react-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { StackScreenProps } from "@react-navigation/stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, regionLocale } from "../api/client";
import { useAuthStore } from "../auth/store";
import { type Routes, useOpenPost } from "../navigation";
import { useOpenProduct } from "../queries/store";
import { Tap, Photo, Label } from "../components";
import { useUI, yellow } from "../hooks/useUI";
import {
  confirmClear,
  contentEntry,
  entryKey,
  type Entry,
  useHistory,
  usePaused,
} from "../history";
import { useBodyPaint } from "../monitoring/Page";

function day(time: number) {
  const date = new Date(time),
    now = new Date();
  if (date.toDateString() === now.toDateString()) return "今天";
  now.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "昨天";
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}

export function StoreFavorites({
  route,
  navigation: nav,
}: StackScreenProps<Routes, "StoreFavorites">) {
  const history = !!route.params?.history;
  const uid = useAuthStore((s) => s.session?.userId) ?? "";
  const { c } = useUI(),
    inset = useSafeAreaInsets();
  const visits = useHistory(uid);
  const [tab, select] = useState<Entry["kind"]>(
    history ? (visits[0]?.kind ?? "shop") : "shop",
  );
  const [search, setSearch] = useState<string>();
  const [manage, setManage] = useState(false);
  const [alphabetical, sort] = useState(false);
  const openProduct = useOpenProduct(),
    openPost = useOpenPost();
  const [paused] = usePaused(uid);
  const stores = useInfiniteQuery({
    queryKey: ["store-favorites", uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.favorites(pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled: !!uid && !history && tab !== "content",
  });
  const posts = useInfiniteQuery({
    queryKey: ["saved", uid, regionLocale],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.saved(pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled: !!uid && !history && tab === "content",
  });
  const q = tab === "content" ? posts : stores;
  useBodyPaint("StoreFavorites", history ? 1 : q.dataUpdatedAt);
  const cache = useQueryClient();
  const remove = useMutation({
    mutationFn: async (e: Entry) => {
      if (uid !== useAuthStore.getState().session?.userId) throw Error();
      if (e.kind === "content") await api.react(e.post.id, "save", false);
      else
        await api.favorite(
          e.shopId,
          e.kind === "product" ? e.productId : undefined,
          false,
        );
    },
    onSuccess: async (_, e) => {
      const keys =
        e.kind === "content"
          ? ["saved", "post", "person", "shop", "feed"]
          : ["store-favorites", "reviews"];
      await Promise.all(
        keys.map((k) => cache.invalidateQueries({ queryKey: [k] })),
      );
    },
    onError: () => Alert.alert("取消收藏失败，请重试"),
  });
  const items: (Entry & { time?: number })[] = history
    ? visits
    : tab === "content"
      ? (posts.data?.pages.flatMap((p) => p.items.map(contentEntry)) ?? [])
      : (stores.data?.pages.flatMap((p) =>
          p.items.map((i): Entry => ({
            name: i.name,
            cover: i.cover,
            shopId: i.shopId,
            ...(i.productId
              ? {
                  kind: "product",
                  productId: i.productId,
                  subtitle: i.shopName,
                }
              : { kind: "shop", coverTone: i.coverTone, subtitle: "商户" }),
          })),
        ) ?? []);
  const keyword = search?.trim().toLowerCase() ?? "";
  const rows = items.filter(
    (e) =>
      e.kind === tab &&
      (e.name + " " + e.subtitle).toLowerCase().includes(keyword),
  );
  if (alphabetical) rows.sort((a, b) => a.name.localeCompare(b.name, "zh"));
  const more = !history && q.hasNextPage && !q.isFetching && !q.isError;
  const { fetchNextPage } = q;
  React.useEffect(() => {
    if (more && (keyword || alphabetical || rows.length === 0))
      void fetchNextPage();
  }, [more, keyword, alphabetical, rows.length, fetchNextPage]);
  const motion = usePullRefresh(q, tab, undefined, undefined, !history);
  if (!uid) return null;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <PageHeader
        title={history ? "最近浏览" : "收藏"}
        action={
          <>
            {history ? (
              <Tap
                style={{ padding: 10, minHeight: 44, justifyContent: "center" }}
                disabled={!visits.length}
                onPress={() => confirmClear(uid)}
              >
                <Label size={13}>清空全部</Label>
              </Tap>
            ) : (
              <>
                <Tap
                  style={{
                    width: 44,
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  accessibilityLabel="搜索收藏"
                  onPress={() =>
                    setSearch(search === undefined ? "" : undefined)
                  }
                >
                  {search === undefined ? (
                    <Search size={21} color={c.ink} />
                  ) : (
                    <X color={c.ink} />
                  )}
                </Tap>
                <Tap
                  style={{
                    minHeight: 44,
                    minWidth: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={() => setManage(!manage)}
                >
                  <Label>{manage ? "完成" : "管理"}</Label>
                </Tap>
              </>
            )}
          </>
        }
      />
      {search !== undefined && (
        <TextInput
          autoFocus
          value={search}
          onChangeText={setSearch}
          placeholder="搜索当前分类"
          placeholderTextColor={c.sub}
          style={{
            backgroundColor: c.soft,
            color: c.ink,
            borderRadius: 13,
            marginHorizontal: 18,
            marginVertical: 6,
            paddingHorizontal: 15,
            minHeight: 46,
          }}
        />
      )}
      <View
        className="flex-row justify-center"
        style={{ paddingHorizontal: 12 }}
      >
        {(["shop", "product", "content"] as const).map((k, i) => (
          <Tap
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            style={{
              flex: 1,
              minHeight: 48,
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingTop: 5,
            }}
            onPress={() => select(k)}
          >
            <Label
              size={tab === k ? 17 : 15}
              muted={tab !== k}
              bold={tab === k}
            >
              {[history ? "商户" : "地点/商户", "商品", "内容"][i]}
            </Label>
            <View
              style={{
                height: 4,
                width: 24,
                borderRadius: 2,
                backgroundColor: tab === k ? yellow : "transparent",
              }}
            />
          </Tap>
        ))}
      </View>
      {!history && (
        <View
          className="flex-row"
          style={{ paddingHorizontal: 18, gap: 8, paddingVertical: 6 }}
        >
          {[tab === "content" ? "默认排序" : "收藏时间", "名称排序"].map(
            (t, i) => (
              <Choice
                key={t}
                title={t}
                active={alphabetical === !!i}
                select={() => sort(!!i)}
              />
            ),
          )}
        </View>
      )}
      <PullFrame motion={motion}>
        <FlatList
          {...motion.list}
          style={{ backgroundColor: c.feed }}
          key={tab}
          data={rows}
          keyExtractor={entryKey}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: inset.bottom + 24 }}
          onEndReached={() => {
            if (more) void q.fetchNextPage();
          }}
          renderItem={({ item: e, index }) => {
            const size = history ? 66 : 76;
            return (
              <>
                {e.time &&
                (!index || day(e.time) !== day(rows[index - 1].time!)) ? (
                  <Label
                    size={12}
                    muted
                    style={{
                      paddingTop: 16,
                      paddingHorizontal: 18,
                      fontWeight: "600",
                    }}
                  >
                    {day(e.time)}
                  </Label>
                ) : null}
                <View
                  className="flex-row items-center"
                  style={{
                    marginHorizontal: 18,
                    marginTop: 12,
                    paddingHorizontal: 12,
                    backgroundColor: c.card,
                    borderRadius: 16,
                    gap: 6,
                  }}
                >
                  <Tap
                    className="flex-1 flex-row items-center"
                    style={{ gap: 12, paddingVertical: 12 }}
                    onPress={() =>
                      e.kind === "content"
                        ? openPost(e.post, entryKey(e))
                        : e.kind === "product"
                          ? openProduct(e.shopId, e.productId)
                          : nav.push("Shop", {
                              shopId: e.shopId,
                              cover: e.cover,
                              coverTone: e.coverTone,
                            })
                    }
                  >
                    <View
                      className="items-center justify-center"
                      style={{
                        width: size,
                        height: size,
                        borderRadius: 12,
                        overflow: "hidden",
                        backgroundColor: c.soft,
                      }}
                    >
                      {e.cover ? (
                        <Photo uri={e.cover} />
                      ) : (
                        <Label muted>{e.name.slice(0, 1)}</Label>
                      )}
                    </View>
                    <View className="flex-1" style={{ gap: 5 }}>
                      <Label size={15} bold lines={2}>
                        {e.name}
                      </Label>
                      {e.rating != null && (
                        <View
                          className="flex-row items-center"
                          style={{ gap: 2 }}
                        >
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star
                              key={i}
                              size={13}
                              color={c.gold}
                              fill={
                                i <= Math.round(e.rating!)
                                  ? c.gold
                                  : "transparent"
                              }
                            />
                          ))}
                          <Label size={12} color={c.gold}>
                            {" "}
                            {e.rating.toFixed(1)}
                          </Label>
                        </View>
                      )}
                      <Label muted size={13} lines={2}>
                        {e.subtitle}
                      </Label>
                    </View>
                  </Tap>
                  {manage && (
                    <Tap
                      disabled={remove.isPending}
                      onPress={() =>
                        Alert.alert("取消收藏？", e.name, [
                          { text: "保留" },
                          {
                            text: "取消收藏",
                            style: "destructive",
                            onPress: () => remove.mutate(e),
                          },
                        ])
                      }
                    >
                      <Label
                        color={c.danger}
                        size={13}
                        style={{ paddingVertical: 14 }}
                      >
                        取消收藏
                      </Label>
                    </Tap>
                  )}
                </View>
              </>
            );
          }}
          ListFooterComponent={
            <View className="items-center p-6">
              {!history && q.isError ? (
                <Tap
                  onPress={() =>
                    void (q.isFetchNextPageError
                      ? q.fetchNextPage()
                      : q.refetch())
                  }
                >
                  <Label>加载失败，点击重试</Label>
                </Tap>
              ) : !history && (q.isFetchingNextPage || q.isPending) ? (
                <View style={{ width: "100%" }}>
                  <RowSkeleton />
                </View>
              ) : more ? null : rows.length ? (
                <Label muted size={13}>
                  没有更多了
                </Label>
              ) : (
                <EmptyState
                  icon={keyword ? Search : history ? Clock3 : Bookmark}
                  text={
                    keyword
                      ? "未找到匹配的收藏"
                      : history
                        ? paused
                          ? "已暂停记录，可在隐私管理中开启"
                          : "暂无浏览记录"
                        : "暂无收藏"
                  }
                />
              )}
            </View>
          }
        />
      </PullFrame>
    </View>
  );
}
