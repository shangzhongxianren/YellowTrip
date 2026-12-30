import React, { useState } from "react";
import { View, FlatList, TextInput, Alert } from "react-native";
import { ChevronLeft, Search, Star, X } from "lucide-react-native";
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
import { Tap, Photo, Label, Spinner } from "../components";
import { useUI } from "../hooks/useUI";
import {
  confirmClear,
  contentEntry,
  entryKey,
  type Entry,
  useHistory,
  usePaused,
} from "../history";
import { useBodyPaint } from "../monitoring/Page";

const accent = "#FF753D";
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
  if (!uid) return null;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <View
        style={{ height: 52, alignItems: "center", justifyContent: "center" }}
      >
        <Tap
          accessibilityLabel="返回"
          style={{ position: "absolute", left: 4, padding: 10 }}
          onPress={() => nav.goBack()}
        >
          <ChevronLeft color={c.ink} />
        </Tap>
        <Label bold={!history} size={17}>
          {history ? "最近浏览" : "收藏"}
        </Label>
        <View
          className="flex-row items-center"
          style={{ position: "absolute", right: 10, gap: 14 }}
        >
          {history ? (
            <Tap
              style={{ padding: 9, borderRadius: 20, backgroundColor: c.soft }}
              onPress={() => confirmClear(uid)}
            >
              <Label size={13}>清空全部</Label>
            </Tap>
          ) : (
            <>
              <Tap
                hitSlop={6}
                accessibilityLabel="搜索收藏"
                onPress={() => setSearch(search === undefined ? "" : undefined)}
              >
                {search === undefined ? (
                  <Search size={21} color={c.ink} />
                ) : (
                  <X color={c.ink} />
                )}
              </Tap>
              <Tap hitSlop={6} onPress={() => setManage(!manage)}>
                <Label>{manage ? "完成" : "管理"}</Label>
              </Tap>
            </>
          )}
        </View>
      </View>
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
            borderRadius: 18,
            marginHorizontal: 14,
            paddingHorizontal: 15,
            height: 40,
          }}
        />
      )}
      <View
        className="flex-row justify-center"
        style={{ gap: history ? 26 : 38 }}
      >
        {(["shop", "product", "content"] as const).map((k, i) => (
          <Tap
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            style={{ paddingVertical: 10 }}
            onPress={() => select(k)}
          >
            <Label size={15} bold={tab === k}>
              {[history ? "商户" : "地点/商户", "商品", "内容"][i]}
            </Label>
            <View
              style={{
                height: 3,
                borderRadius: 2,
                backgroundColor: tab === k ? accent : "transparent",
              }}
            />
          </Tap>
        ))}
      </View>
      {!history && (
        <View
          className="flex-row"
          style={{ paddingHorizontal: 12, gap: 8, paddingBottom: 6 }}
        >
          {[tab === "content" ? "默认排序" : "收藏时间", "名称排序"].map(
            (t, i) => (
              <Tap
                key={t}
                onPress={() => sort(!!i)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 16,
                  backgroundColor: alphabetical === !!i ? "#FF75221A" : c.soft,
                }}
              >
                <Label size={12} color={alphabetical === !!i ? accent : c.sub}>
                  {t}
                </Label>
              </Tap>
            ),
          )}
        </View>
      )}
      <FlatList
        key={tab}
        data={rows}
        keyExtractor={entryKey}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: inset.bottom + 24 }}
        onEndReached={() => {
          if (more) void q.fetchNextPage();
        }}
        renderItem={({ item: e, index }) => {
          const size = history ? 60 : 76;
          return (
            <>
              {e.time &&
              (!index || day(e.time) !== day(rows[index - 1].time!)) ? (
                <Label
                  size={12}
                  muted
                  style={{
                    backgroundColor: c.soft,
                    paddingVertical: 5,
                    paddingHorizontal: 13,
                  }}
                >
                  {day(e.time)}
                </Label>
              ) : null}
              <View
                className="flex-row items-center"
                style={{
                  paddingHorizontal: 10,
                  borderBottomWidth: 0.5,
                  borderColor: c.line,
                }}
              >
                <Tap
                  className="flex-1 flex-row items-center"
                  style={{ gap: 10, paddingVertical: 11 }}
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
                      borderRadius: history ? 5 : 9,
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
                            color={accent}
                            fill={
                              i <= Math.round(e.rating!)
                                ? accent
                                : "transparent"
                            }
                          />
                        ))}
                        <Label size={12} color={accent}>
                          {" "}
                          {e.rating.toFixed(1)}
                        </Label>
                      </View>
                    )}
                    <Label muted size={12} lines={2}>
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
                    <Label color={accent} size={13}>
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
            ) : !history && (q.isFetching || more) ? (
              <Spinner />
            ) : (
              <Label muted size={13}>
                {rows.length
                  ? "没有更多了～"
                  : keyword
                    ? "未找到匹配的收藏"
                    : history
                      ? paused
                        ? "已暂停记录，可在隐私管理中开启"
                        : "暂无浏览记录"
                      : "暂无收藏"}
              </Label>
            )}
          </View>
        }
      />
    </View>
  );
}
