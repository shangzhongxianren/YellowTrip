import React, { useState } from "react";
import { View, StyleSheet, Linking, Alert } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import type * as S from "@yellow-trip/contract/schemas";
import { useTripNav, type Routes } from "../navigation";
import { useUI } from "../hooks/useUI";
import { guard, useAuthStore } from "../auth/store";
import { api, regionLocale } from "../api/client";
import {
  OfficialBadge,
  Avatar,
  Label,
  Tap,
  Button,
  Icon,
  Photo,
  Spinner,
  yellow,
} from "../components";
import { Skeleton } from "../components/Skeleton";

const rounded = { borderTopLeftRadius: 22, borderTopRightRadius: 22 };
const orange = "#E85725";
function Back() {
  const nav = useTripNav();
  return (
    <Tap
      accessibilityLabel="返回"
      onPress={() => nav.goBack()}
      className="absolute top-3 left-3 rounded-full items-center justify-center"
      style={{
        width: 44,
        height: 44,
        zIndex: 10,
        backgroundColor: "#19151299",
      }}
    >
      <Icon name="back" color="white" />
    </Tap>
  );
}
function Wait({ error, retry }: { error: Error | null; retry: () => void }) {
  const { c, width } = useUI();
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <Back />
      {error ? (
        <View className="flex-1 justify-center items-center gap-4">
          <Label>{error.message}</Label>
          <Button label="重试" onPress={retry} />
        </View>
      ) : (
        <>
          <Skeleton style={{ height: width * 0.72 }} />
          <View className="p-4 gap-4">
            <Skeleton style={{ height: 30, width: "60%" }} />
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} style={{ height: 100, borderRadius: 12 }} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}
function End({
  query,
}: {
  query: {
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: () => void;
  };
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View className="items-center py-4" style={{ marginBottom: bottom }}>
      {query.isFetchingNextPage ? (
        <Spinner />
      ) : query.isFetchNextPageError ? (
        <Button label="加载更多" onPress={() => query.fetchNextPage()} />
      ) : null}
    </View>
  );
}
function useRead() {
  const nav = useTripNav();
  return (post: S.Card) =>
    nav.push("PostDetail", {
      post,
      sourceKey: "showcase:" + post.id,
      origin: { x: 0, y: 0, width: 0, height: 0 },
    });
}
function Tile({ post }: { post: S.Card }) {
  const open = useRead();
  const { c } = useUI();
  return (
    <Tap
      onPress={() => open(post)}
      style={{
        margin: 4,
        flex: 1,
        overflow: "hidden",
        borderRadius: 13,
        backgroundColor: c.soft,
      }}
    >
      <View style={{ aspectRatio: 0.86 }}>
        <Photo uri={post.cover.url} ratio={1 / 0.86} />
        <View
          className="absolute bottom-2 right-2 rounded-full px-2 py-1 flex-row items-center gap-1"
          style={{ backgroundColor: "#12121299" }}
        >
          <Icon
            name="heart"
            size={13}
            color="white"
            fill={post.viewer.liked ? "#F0444B" : "none"}
          />
          <Label size={12} color="white">
            {post.likeCount}
          </Label>
        </View>
      </View>
      <Label size={14} lines={2} bold style={{ margin: 10 }}>
        {post.title}
      </Label>
    </Tap>
  );
}
export function Topic({ route }: StackScreenProps<Routes, "Topic">) {
  const { topic, regionId } = route.params,
    { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const q = useInfiniteQuery({
    queryKey: ["feed", "topic", regionId, topic, regionLocale, uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.search(regionId, "#" + topic, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
  if (!q.data) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <Back />
      <Label
        style={{
          textAlign: "center",
          paddingVertical: 21,
          paddingHorizontal: 62,
        }}
        bold
        size={18}
      >
        #{topic}
      </Label>
      <LegendList
        numColumns={2}
        data={q.data.pages.flatMap((p) => p.items)}
        keyExtractor={(p) => p.id}
        estimatedItemSize={250}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
        }}
        renderItem={({ item }) => <Tile post={item} />}
        ListEmptyComponent={<Empty text="当前城市暂无相关动态" />}
        ListFooterComponent={<End query={q} />}
      />
    </View>
  );
}
function ReviewRow({ item }: { item: S.Activity }) {
  const { c } = useUI(),
    nav = useTripNav(),
    read = useRead();
  const { comment: m, post } = item;
  if (!m) return null;
  return (
    <View
      className="mx-4 py-4 gap-2"
      style={{ borderBottomWidth: 1, borderColor: c.line }}
    >
      <Tap
        className="flex-row items-center gap-2"
        onPress={() => nav.push("Person", { userId: m.author.id })}
      >
        <Avatar uri={m.author.avatarUrl} size={32} />
        <Label bold style={{ flex: 1 }}>
          {m.author.nickname}
        </Label>
        <Label muted size={11}>
          {m.createdAt.slice(0, 10)}
        </Label>
      </Tap>
      <Tap className="flex-row gap-3" onPress={() => read(post)}>
        <View className="flex-1 gap-2">
          <Label size={15}>
            {m.replyTo ? "回复 " + m.replyTo.nickname + " · " : ""}
            {m.content}
          </Label>
          <Label muted lines={1} size={12}>
            来自《{post.title}》
          </Label>
        </View>
        <View
          className="rounded-lg overflow-hidden"
          style={{ width: 62, height: 62 }}
        >
          <Photo uri={post.cover.url} />
        </View>
      </Tap>
    </View>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <View className="items-center py-10">
      <Label muted>{text}</Label>
    </View>
  );
}
const tabs = ["posts", "likes", "comments"] as const;
export function Person({
  route,
  navigation,
}: StackScreenProps<Routes, "Person">) {
  const { userId } = route.params,
    { width, c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const [tab, pick] = useState<(typeof tabs)[number]>("posts");
  const cache = useQueryClient();
  const key = ["person", userId, uid, regionLocale];
  const q = useInfiniteQuery({
    queryKey: [...key, tab],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.person(userId, tab, pageParam),
    getNextPageParam: (last) => last.nextCursor,
  });
  const first = cache.getQueryData<{ pages: S.Person[] }>([...key, "posts"])
    ?.pages[0];
  const d = q.data?.pages[0] ?? first;
  const follow = useMutation({
    mutationFn: () => api.follow(userId, !d?.isFollowing),
    onError: (e) => Alert.alert(e.message),
    onSuccess: () =>
      Promise.all(
        ["post", "person", "connections", "feed"].map((k) =>
          cache.invalidateQueries({ queryKey: [k] }),
        ),
      ),
  });
  if (!d) return <Wait error={q.error} retry={q.refetch} />;
  const { author: a } = d,
    cover = first?.cover ?? d.cover;
  const rows = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <LegendList
        key={tab}
        data={rows}
        numColumns={tab === "comments" ? 1 : 2}
        estimatedItemSize={tab === "comments" ? 140 : 250}
        keyExtractor={(i) => i.comment?.id ?? i.post.id}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
        }}
        ListHeaderComponent={
          <View style={{ backgroundColor: "#28241E" }}>
            <View
              style={{
                minHeight: width * 0.69,
                paddingHorizontal: 22,
                paddingTop: 82,
                paddingBottom: 44,
                gap: 25,
                justifyContent: "flex-end",
              }}
            >
              {cover && (
                <View style={StyleSheet.absoluteFill}>
                  <Photo uri={cover} ratio={0.72} />
                </View>
              )}
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: "#15110E88" },
                ]}
              />
              <Back />
              <View className="flex-row gap-4 items-center">
                <View
                  className="rounded-full"
                  style={{ padding: 2, backgroundColor: "white" }}
                >
                  <Avatar uri={a.avatarUrl} size={78} />
                </View>
                <View className="flex-1 gap-2">
                  <Label size={24} color="white" bold>
                    {a.nickname}
                  </Label>
                  {a.badge === "官方" ? (
                    <OfficialBadge />
                  ) : (
                    (a.badge || a.cityName) && (
                      <Label color="#FFECAD" bold size={12}>
                        {[a.badge, a.cityName].filter(Boolean).join(" · ")}
                      </Label>
                    )
                  )}
                </View>
              </View>
              <View className="flex-row items-center gap-5">
                {(["fans", "following", "likes"] as const).map((k, i) => {
                  const stat = (
                    <>
                      <Label bold color="white" size={18}>
                        {d[k]}
                      </Label>
                      <Label color="#FAF5EE" size={12}>
                        {["粉丝", "关注", "获赞"][i]}
                      </Label>
                    </>
                  );
                  return k === "likes" ? (
                    <View key={k}>{stat}</View>
                  ) : (
                    <Tap
                      key={k}
                      onPress={() =>
                        navigation.push("Connections", { userId, tab: k })
                      }
                    >
                      {stat}
                    </Tap>
                  );
                })}
                <View className="flex-1" />
                {uid !== userId && (
                  <Button
                    size="sm"
                    label={d.isFollowing ? "已关注" : "＋ 关注"}
                    variant={d.isFollowing ? "secondary" : "primary"}
                    loading={follow.isPending}
                    onPress={async () => {
                      if (await guard()) follow.mutate();
                    }}
                  />
                )}
              </View>
            </View>
            <View
              className="flex-row justify-around"
              style={{
                ...rounded,
                backgroundColor: c.card,
                marginTop: -20,
                paddingVertical: 8,
              }}
            >
              {tabs.map((k, i) => (
                <Tap
                  key={k}
                  className="items-center py-2 gap-1"
                  accessibilityState={{ selected: k === tab }}
                  onPress={() => pick(k)}
                >
                  <Label size={16} bold={k === tab} muted={k !== tab}>
                    {["动态", "点赞", "评论 " + d.comments][i]}
                  </Label>
                  <View
                    style={{
                      height: 4,
                      width: 24,
                      borderRadius: 2,
                      backgroundColor: k === tab ? yellow : "transparent",
                    }}
                  />
                </Tap>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.comment ? <ReviewRow item={item} /> : <Tile post={item.post} />
        }
        ListEmptyComponent={
          q.isPending ? (
            <Skeleton style={{ height: 200, margin: 12 }} />
          ) : q.error ? (
            <Button label="重试" onPress={() => q.refetch()} />
          ) : (
            <Empty text="暂无动态" />
          )
        }
        ListFooterComponent={<End query={q} />}
      />
    </View>
  );
}
export function Connections({
  route,
  navigation,
}: StackScreenProps<Routes, "Connections">) {
  const { userId, tab } = route.params,
    { c } = useUI();
  const q = useInfiniteQuery({
    queryKey: ["connections", userId, tab],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.connections(userId, tab, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
  if (!q.data) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <Back />
      <Label
        style={{ textAlign: "center", paddingVertical: 22 }}
        bold
        size={17}
      >
        {tab === "fans" ? "粉丝" : "关注"}
      </Label>
      <LegendList
        data={q.data.pages.flatMap((p) => p.items)}
        keyExtractor={(i) => i.id}
        estimatedItemSize={72}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
        }}
        renderItem={({ item }) => (
          <Tap
            onPress={() => navigation.push("Person", { userId: item.id })}
            className="p-4 gap-3 flex-row items-center"
          >
            <Avatar size={42} uri={item.avatarUrl} />
            <Label bold style={{ flex: 1 }}>
              {item.nickname}
            </Label>
            <Icon name="next" />
          </Tap>
        )}
        ListEmptyComponent={<Empty text="暂无用户" />}
        ListFooterComponent={<End query={q} />}
      />
    </View>
  );
}
function price(p: Pick<S.Goods, "priceMinor" | "currency">) {
  return new Intl.NumberFormat(regionLocale, {
    style: "currency",
    currency: p.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(p.priceMinor / 100);
}
type ProductRow = {
  kind: "product";
  p?: S.Store["products"][number];
  k?: string;
  id: string;
};
function ProductLine({
  shop,
  k,
  p,
  selected,
  pick,
}: {
  shop: S.Store;
  selected: string;
  pick: (k: string) => void;
} & ProductRow) {
  const { c } = useUI(),
    nav = useTripNav();
  return (
    <View className="flex-row">
      <View style={{ width: "24%", backgroundColor: c.soft }}>
        {k && (
          <Tap
            key={k}
            style={{
              paddingVertical: 17,
              paddingHorizontal: 8,
              backgroundColor: k === selected ? c.card : c.soft,
              borderLeftWidth: 4,
              borderColor: k === selected ? yellow : "transparent",
            }}
            onPress={() => pick(k)}
          >
            <Label bold={k === selected} muted={k !== selected} size={13}>
              {k}
            </Label>
          </Tap>
        )}
      </View>
      <View className="flex-1 px-3 pb-4">
        {p && (
          <Tap
            key={p.id}
            className="flex-row gap-3 items-start"
            onPress={() =>
              nav.push("Product", { shopId: shop.shopId, productId: p.id })
            }
          >
            <View
              className="overflow-hidden rounded-xl items-center justify-center"
              style={{
                width: "34%",
                aspectRatio: 1,
                backgroundColor: c.soft,
              }}
            >
              {p.cover || shop.cover ? (
                <Photo uri={(p.cover || shop.cover)!} />
              ) : (
                <Icon name="gallery" />
              )}
            </View>
            <View className="flex-1 gap-1">
              <Label bold size={16} lines={2}>
                {p.name}
              </Label>
              {!!p.summary && (
                <Label muted size={12} lines={2}>
                  {p.summary}
                </Label>
              )}
              <Label color={orange} size={18} bold>
                {price(p)}
              </Label>
            </View>
          </Tap>
        )}
      </View>
    </View>
  );
}
function Section({ s }: { s: S.SectionBlock }) {
  const { width, c } = useUI(),
    hero = s.kind === "feature",
    portrait = s.kind === "team",
    gallery = s.kind === "gallery";
  const tile = (i: S.SectionBlock["items"][number]) => (
    <View
      key={i.id}
      className="overflow-hidden rounded-2xl"
      style={{
        width: hero ? width - 32 : portrait ? 132 : gallery ? 233 : 175,
        backgroundColor: c.soft,
      }}
    >
      <View
        style={{
          aspectRatio: hero ? 2 : portrait ? 0.8 : gallery ? 1.45 : 1.18,
          backgroundColor: portrait ? "#EFE4D6" : "#FDEACC",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {i.image ? (
          <Photo
            uri={i.image}
            ratio={hero ? 0.5 : portrait ? 1.25 : gallery ? 0.69 : 0.85}
          />
        ) : (
          <Label bold color="#774D2E" size={30}>
            {i.name.slice(0, 1)}
          </Label>
        )}
        {!!i.tag && (
          <View
            className="absolute top-2 left-2 rounded-full px-2 py-1"
            style={{
              backgroundColor: portrait ? "#382619CC" : "#FFE289",
              maxWidth: "90%",
            }}
          >
            <Label size={11} bold color={portrait ? "white" : "#502F19"}>
              {i.tag}
            </Label>
          </View>
        )}
      </View>
      <View className="p-3 gap-1">
        <Label bold size={15}>
          {i.name}
        </Label>
        {!!i.description && (
          <Label muted size={12}>
            {i.description}
          </Label>
        )}
      </View>
    </View>
  );
  return (
    <View
      className="py-4 gap-3"
      style={{ borderTopWidth: 7, borderColor: c.page }}
    >
      <Label size={18} bold style={{ marginHorizontal: 16 }}>
        {s.title}
      </Label>
      <LegendList
        horizontal
        data={s.items}
        keyExtractor={(i) => i.id}
        estimatedItemSize={
          hero ? width - 20 : portrait ? 144 : gallery ? 245 : 187
        }
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        renderItem={({ item }) => (
          <View style={{ marginRight: 12 }}>{tile(item)}</View>
        )}
      />
    </View>
  );
}
function StoreHeader({ d }: { d: S.Store }) {
  const { c, width } = useUI();
  return (
    <View>
      <View style={{ backgroundColor: "#402A20" }}>
        <View style={{ height: d.cover ? width * 0.6 : 90 }}>
          {d.cover && <Photo uri={d.cover} ratio={0.6} />}
          <Back />
        </View>
        <View
          style={{
            ...rounded,
            backgroundColor: "#402A20",
            marginTop: -22,
            padding: 20,
            paddingBottom: 44,
            gap: 9,
          }}
        >
          <Label size={23} bold color="#FFF8ED">
            {d.name}
          </Label>
          <View className="flex-row gap-2 items-center flex-wrap">
            {d.rating !== null && (
              <Label color="#FFAB55" bold size={16}>
                ★ {d.rating.toFixed(1)}
              </Label>
            )}
            <Label color="#F7DEC2">
              {d.comments} 条评论　·　{d.category}
            </Label>
          </View>
          {!!d.intro && <Label color="white">{d.intro}</Label>}
          {!!d.hours && (
            <Label color="#F7DEC2" size={13}>
              营业时间　{d.hours}
            </Label>
          )}
          <Tap
            className="flex-row items-center gap-1"
            onPress={() =>
              void Linking.openURL(d.maps).catch(() =>
                Alert.alert("暂时无法打开地图"),
              )
            }
          >
            <Icon name="pin" size={16} color="#F7DEC2" />
            <Label color="#F7DEC2" size={13} style={{ flex: 1 }}>
              {d.address || "Google 地图"}
            </Label>
            <Icon name="next" color="white" size={15} />
          </Tap>
        </View>
        <View
          style={{
            ...rounded,
            backgroundColor: c.card,
            height: 22,
            marginTop: -22,
          }}
        />
      </View>
      {d.products.length > 0 && (
        <Label
          bold
          size={18}
          style={{ marginHorizontal: 16, marginBottom: 16 }}
        >
          店铺商品
        </Label>
      )}
    </View>
  );
}
function Related({ d }: { d: S.Store }) {
  const { c } = useUI(),
    read = useRead();
  return (
    <View>
      {!!d.posts.length && (
        <View
          className="gap-3 py-4"
          style={{ borderTopWidth: 7, borderColor: c.page }}
        >
          <Label bold size={18} style={{ marginLeft: 16 }}>
            相关动态
          </Label>
          <LegendList
            horizontal
            data={d.posts}
            keyExtractor={(p) => p.id}
            estimatedItemSize={158}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            renderItem={({ item: p }) => (
              <Tap
                key={p.id}
                style={{ width: 146, gap: 8, marginRight: 12 }}
                onPress={() => read(p)}
              >
                <View
                  className="overflow-hidden rounded-xl"
                  style={{ height: 106 }}
                >
                  <Photo uri={p.cover.url} ratio={0.73} />
                </View>
                <Label bold lines={2}>
                  {p.title}
                </Label>
              </Tap>
            )}
          />
        </View>
      )}
      <Label
        bold
        size={18}
        style={{
          borderTopWidth: 7,
          borderColor: c.page,
          paddingTop: 16,
          paddingHorizontal: 16,
        }}
      >
        文章评论 · {d.comments}
      </Label>
    </View>
  );
}
export function Shop({ route }: StackScreenProps<Routes, "Shop">) {
  const [chosen, pick] = useState("");
  const { shopId } = route.params,
    { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const q = useInfiniteQuery({
    queryKey: ["shop", shopId, regionLocale, uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.shop(shopId, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
  if (!q.data) return <Wait error={q.error} retry={q.refetch} />;
  const d = q.data.pages[0];
  const groups = [...new Set(d.products.map((p) => p.category))],
    selected = groups.includes(chosen) ? chosen : groups[0];
  const products = d.products.filter((p) => p.category === selected);
  const rows: (
    | ProductRow
    | { kind: "section"; s: S.SectionBlock; id: string }
    | { kind: "related"; id: string }
    | { kind: "comment"; review: S.Activity; id: string }
  )[] = [];
  for (let i = 0; i < Math.max(groups.length, products.length); i++) {
    const p = products[i],
      k = groups[i];
    rows.push({ kind: "product", p, k, id: p ? "p:" + p.id : "k:" + k });
  }
  for (const s of d.sections)
    rows.push({ kind: "section", s, id: "s:" + s.id });
  rows.push({ kind: "related", id: "related" });
  for (const page of q.data.pages)
    for (const review of page.items)
      if (review.comment)
        rows.push({ kind: "comment", review, id: "m:" + review.comment.id });
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <LegendList
        data={rows}
        keyExtractor={(i) => i.id}
        estimatedItemSize={144}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
        }}
        ListHeaderComponent={<StoreHeader d={q.data.pages[0]} />}
        renderItem={({ item }) =>
          item.kind === "product" ? (
            <ProductLine {...item} shop={d} selected={selected} pick={pick} />
          ) : item.kind === "section" ? (
            <Section s={item.s} />
          ) : item.kind === "related" ? (
            <>
              <Related d={d} />
              {!d.comments && <Empty text="还没有评论" />}
            </>
          ) : (
            <ReviewRow item={item.review} />
          )
        }
        ListFooterComponent={<End query={q} />}
      />
    </View>
  );
}
function RichPhoto({ uri }: { uri: string }) {
  const [ratio, set] = useState(1);
  return (
    <View
      className="overflow-hidden rounded-xl"
      style={{ aspectRatio: 1 / ratio }}
    >
      <Photo uri={uri} onRatio={set} />
    </View>
  );
}
export function Product({ route }: StackScreenProps<Routes, "Product">) {
  const { shopId, productId } = route.params,
    { width, c } = useUI(),
    { bottom } = useSafeAreaInsets();
  const q = useQuery({
    queryKey: ["product", shopId, productId, regionLocale],
    queryFn: () => api.product(shopId, productId),
  });
  const p = q.data;
  if (!p) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <LegendList
      data={p.blocks}
      estimatedItemSize={110}
      keyExtractor={(b, i) => p.id + ":" + b.kind + ":" + i}
      style={{ flex: 1, backgroundColor: c.page }}
      contentContainerStyle={{ paddingBottom: bottom + 20 }}
      ListHeaderComponent={
        <View>
          <View
            style={{
              height: p.cover ? width * 0.92 : 84,
              backgroundColor: "#472C1F",
            }}
          >
            {p.cover && <Photo uri={p.cover} ratio={0.92} />}
            <Back />
          </View>
          <View
            style={{
              backgroundColor: orange,
              paddingHorizontal: 12,
              marginBottom: 26,
            }}
          >
            <View className="px-2 py-3 flex-row items-center justify-between gap-3">
              <Label size={26} bold color="white">
                {price(p)}
              </Label>
              <Label color="white" lines={1} style={{ flexShrink: 1 }}>
                {p.category}
              </Label>
            </View>
            <View
              className="rounded-2xl p-4 gap-2"
              style={{ backgroundColor: c.card, marginBottom: -20 }}
            >
              <Label size={21} bold>
                {p.name}
              </Label>
              {!!p.summary && <Label>{p.summary}</Label>}
              <Label muted size={12}>
                {p.shopName}
              </Label>
            </View>
          </View>
        </View>
      }
      renderItem={({ item: b, index: i }) => (
        <View
          style={{
            backgroundColor: c.card,
            marginHorizontal: 12,
            paddingHorizontal: 16,
            paddingVertical: 9,
          }}
        >
          {b.kind === "image" ? (
            <RichPhoto key={i + b.url} uri={b.url} />
          ) : (
            <Label
              key={i}
              size={b.kind === "heading" ? 19 : 15}
              bold={b.bold || b.kind === "heading"}
              style={[
                { fontStyle: b.italic ? "italic" : "normal" },
                b.kind === "quote" && {
                  padding: 12,
                  backgroundColor: c.soft,
                  borderLeftWidth: 4,
                  borderColor: yellow,
                },
              ]}
            >
              {b.kind === "bullet" ? "•  " : ""}
              {b.text}
            </Label>
          )}
        </View>
      )}
    />
  );
}
