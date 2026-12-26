import React, { useState } from "react";
import { View, Linking, Alert } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import type * as S from "@yellow-trip/contract/schemas";
import { useTripNav, type Routes } from "../navigation";
import { useUI } from "../hooks/useUI";
import { useAuthStore } from "../auth/store";
import { api, regionLocale } from "../api/client";
import {
  Avatar,
  Portrait,
  Label,
  Tap,
  Button,
  Icon,
  Photo,
  Spinner,
  yellow,
} from "../components";
import { Skeleton } from "../components/Skeleton";

const orange = "#E85725";
export function Back() {
  const nav = useTripNav();
  return (
    <Tap
      accessibilityLabel="返回"
      hitSlop={4}
      onPress={() => nav.goBack()}
      className="absolute rounded-full items-center justify-center"
      style={{
        width: 36,
        top: 9,
        left: 12,
        height: 36,
        zIndex: 10,
        backgroundColor: "#19151299",
      }}
    >
      <Icon name="back" size={19} color="white" />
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
export function End({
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
export function Tile({ post }: { post: S.Card }) {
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
export function ReviewRow({ item }: { item: S.Activity }) {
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
export function Empty({ text }: { text: string }) {
  return (
    <View className="items-center py-10">
      <Label muted>{text}</Label>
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
  single,
  shop,
  k,
  p,
  selected,
  pick,
}: {
  single: boolean;
  shop: S.Store;
  selected: string;
  pick: (k: string) => void;
} & ProductRow) {
  const { c } = useUI(),
    nav = useTripNav();
  return (
    <View className="flex-row">
      {!single && (
        <View
          style={{
            width: "24%",
            backgroundColor: c.soft,
            borderTopRightRadius: 12,
            borderBottomRightRadius: 12,
          }}
        >
          {k && (
            <Tap
              key={k}
              style={{
                paddingVertical: 14,
                paddingHorizontal: 8,
                backgroundColor: k === selected ? c.card : "transparent",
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
      )}
      <View className="flex-1 px-3 pb-4">
        {p && (
          <Tap
            key={p.id}
            className="flex-row gap-3 items-start"
            style={
              single
                ? {
                    backgroundColor: c.soft,
                    borderRadius: 14,
                    padding: 10,
                    marginHorizontal: 4,
                    alignItems: "center",
                  }
                : undefined
            }
            onPress={() =>
              nav.push("Product", { shopId: shop.shopId, productId: p.id })
            }
          >
            <View
              className="overflow-hidden rounded-xl items-center justify-center"
              style={{
                width: single ? 86 : "34%",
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
              <View className="flex-row items-center gap-2">
                <Label style={{ flexShrink: 1 }} bold size={15} lines={2}>
                  {p.name}
                </Label>
                {single && (
                  <Label
                    size={11}
                    color={c.gold}
                    lines={1}
                    style={{ maxWidth: "40%" }}
                  >
                    {p.category}
                  </Label>
                )}
              </View>
              {!!p.summary && (
                <Label muted size={12} lines={2}>
                  {p.summary}
                </Label>
              )}
              <Label color={orange} size={17} bold>
                {price(p)}
              </Label>
            </View>
            {single && <Icon name="next" size={15} color={c.sub} />}
          </Tap>
        )}
      </View>
    </View>
  );
}
function SectionTile({
  s,
  i,
}: {
  s: S.SectionBlock;
  i: S.SectionBlock["items"][number];
}) {
  const { width, c } = useUI(),
    hero = s.kind === "feature",
    portrait = s.kind === "team",
    gallery = s.kind === "gallery",
    solo = !hero && s.items.length === 1;
  return (
    <View
      key={i.id}
      className="overflow-hidden rounded-2xl"
      style={{
        flexDirection: solo ? "row" : "column",
        width: hero || solo ? width - 32 : portrait ? 132 : gallery ? 233 : 175,
        backgroundColor: c.soft,
      }}
    >
      <View
        style={{
          width: solo ? 108 : undefined,
          aspectRatio: solo
            ? 1
            : hero
              ? 2
              : portrait
                ? 0.8
                : gallery
                  ? 1.45
                  : 1.18,
          backgroundColor: portrait ? "#EFE4D6" : "#FDEACC",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {i.image ? (
          <Photo
            uri={i.image}
            ratio={
              solo ? 1 : hero ? 0.5 : portrait ? 1.25 : gallery ? 0.69 : 0.85
            }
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
      <View
        className="p-3 gap-1"
        style={solo ? { flex: 1, justifyContent: "center" } : undefined}
      >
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
}
function Section({ s }: { s: S.SectionBlock }) {
  const { width } = useUI();
  return (
    <View>
      <SectionTitle text={s.title} />
      {s.items.length === 1 ? (
        <View style={{ marginHorizontal: 16 }}>
          <SectionTile s={s} i={s.items[0]!} />
        </View>
      ) : (
        <LegendList
          horizontal
          data={s.items}
          keyExtractor={(i) => i.id}
          estimatedItemSize={
            s.kind === "feature"
              ? width - 20
              : s.kind === "team"
                ? 144
                : s.kind === "gallery"
                  ? 245
                  : 187
          }
          showsHorizontalScrollIndicator={false}
          ListHeaderComponent={<View style={{ width: 16 }} />}
          renderItem={({ item }) => (
            <View style={{ marginRight: 12 }}>
              <SectionTile s={s} i={item} />
            </View>
          )}
        />
      )}
    </View>
  );
}
function SectionTitle({ text, count }: { text: string; count?: number }) {
  const { c } = useUI();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginHorizontal: 18,
        marginTop: 20,
        marginBottom: 14,
      }}
    >
      <View
        style={{
          height: 15,
          width: 4,
          borderRadius: 2,
          backgroundColor: yellow,
        }}
      />
      <Label bold size={17}>
        {text}
      </Label>
      {count !== undefined && (
        <View
          style={{
            backgroundColor: c.soft,
            paddingHorizontal: 7,
            paddingVertical: 1,
            borderRadius: 9,
          }}
        >
          <Label muted size={11}>
            {count}
          </Label>
        </View>
      )}
    </View>
  );
}
function StoreHeader({ d }: { d?: S.Store }) {
  const { c, width, dark } = useUI();
  const h = d && !d.cover ? 108 : Math.round(width * 0.61);
  return (
    <View>
      <View
        style={{ height: h, backgroundColor: dark ? "#32302D" : "#F6EBD2" }}
      >
        {d?.cover ? (
          <Photo uri={d.cover} ratio={0.61} />
        ) : !d ? (
          <Skeleton immediate style={{ height: h }} />
        ) : null}
      </View>
      <View
        style={{
          backgroundColor: c.card,
          marginHorizontal: 13,
          marginTop: -35,
          paddingHorizontal: 17,
          paddingTop: 17,
          paddingBottom: 7,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: dark ? c.line : "#EFECE6",
          boxShadow: "0 4px 14px rgba(70,48,23,0.06)",
        }}
      >
        {d ? (
          <>
            <View className="flex-row items-center gap-3">
              <Label bold size={21} style={{ flex: 1 }}>
                {d.name}
              </Label>
              <View
                style={{
                  borderRadius: 8,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  backgroundColor: dark ? "#41361D" : "#FFF4D3",
                  maxWidth: "42%",
                }}
              >
                <Label color={c.gold} size={12} lines={1} bold>
                  {d.category}
                </Label>
              </View>
            </View>
            <View
              className="flex-row items-center flex-wrap gap-2"
              style={{ marginTop: 7, marginBottom: 12 }}
            >
              {d.rating !== null && (
                <Label bold size={14} color={dark ? "#FFBD71" : "#C55712"}>
                  ★ {d.rating.toFixed(1)}
                </Label>
              )}
              {!!d.hours && (
                <Label muted size={12}>
                  营业时间 {d.hours}
                </Label>
              )}
              {d.rating === null && !d.hours && !!d.posts.length && (
                <Label muted size={12}>
                  {d.posts.length} 篇相关动态
                </Label>
              )}
              <Label muted size={12}>
                {d.comments} 条评论
              </Label>
            </View>
            {!!d.intro && (
              <Label style={{ marginBottom: 12, lineHeight: 21 }} size={14}>
                {d.intro}
              </Label>
            )}
            <Tap
              accessibilityLabel={"在地图查看 " + (d.address || d.name)}
              className="flex-row items-center gap-2"
              style={{
                borderTopWidth: 1,
                borderColor: c.line,
                minHeight: 47,
                paddingTop: 5,
              }}
              onPress={() =>
                void Linking.openURL(d.maps).catch(() =>
                  Alert.alert("暂时无法打开地图"),
                )
              }
            >
              <Icon name="pin" size={16} color={c.sub} />
              <Label size={13} style={{ flex: 1 }}>
                {d.address || d.name}
              </Label>
              <View
                className="flex-row items-center gap-1 rounded-full"
                style={{
                  backgroundColor: c.soft,
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                }}
              >
                <Label bold size={12}>
                  地图
                </Label>
                <Label size={13}>↗</Label>
              </View>
            </Tap>
          </>
        ) : (
          <View className="gap-3 pb-3">
            <Skeleton immediate style={{ width: "60%", height: 25 }} />
            <Skeleton immediate style={{ width: "39%", height: 14 }} />
            <Skeleton
              immediate
              style={{ width: "90%", height: 18, marginTop: 15 }}
            />
          </View>
        )}
      </View>
      {!!d?.products.length && (
        <SectionTitle text="店铺商品" count={d.products.length} />
      )}
    </View>
  );
}
function Related({ d }: { d: S.Store }) {
  const { c } = useUI(),
    read = useRead();
  const first = d.posts[0];
  return (
    <View>
      {first && (
        <>
          <SectionTitle text="相关动态" />
          {d.posts.length === 1 ? (
            <Tap
              style={{
                flexDirection: "row",
                gap: 13,
                marginHorizontal: 16,
                backgroundColor: c.soft,
                padding: 10,
                borderRadius: 15,
                alignItems: "center",
              }}
              onPress={() => read(first)}
            >
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 11,
                  overflow: "hidden",
                }}
              >
                <Photo uri={first.cover.url} />
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <Label bold lines={2} size={15}>
                  {first.title}
                </Label>
                <View className="flex-row gap-1 items-center">
                  <Portrait
                    name={first.author.nickname}
                    uri={first.author.avatarUrl}
                    size={18}
                  />
                  <Label muted size={12} lines={1} style={{ flex: 1 }}>
                    {first.author.nickname}
                  </Label>
                  <Icon name="heart" color={c.sub} size={13} />
                  <Label muted size={12}>
                    {first.likeCount}
                  </Label>
                </View>
              </View>
              <Icon name="next" color={c.sub} size={14} />
            </Tap>
          ) : (
            <LegendList
              horizontal
              data={d.posts}
              keyExtractor={(p) => p.id}
              estimatedItemSize={163}
              showsHorizontalScrollIndicator={false}
              ListHeaderComponent={<View style={{ width: 16 }} />}
              renderItem={({ item: p }) => (
                <Tap
                  style={{ width: 151, gap: 8, marginRight: 12 }}
                  onPress={() => read(p)}
                >
                  <View
                    style={{
                      height: 113,
                      borderRadius: 13,
                      overflow: "hidden",
                    }}
                  >
                    <Photo uri={p.cover.url} ratio={0.75} />
                  </View>
                  <Label size={14} bold lines={2}>
                    {p.title}
                  </Label>
                </Tap>
              )}
            />
          )}
        </>
      )}
      <SectionTitle text="文章评论" count={d.comments} />
      {!d.comments && (
        <View
          className="items-center gap-2"
          style={{
            marginHorizontal: 16,
            padding: 20,
            borderRadius: 16,
            backgroundColor: c.soft,
          }}
        >
          <Icon name="message" size={22} color={c.sub} />
          <Label muted size={13}>
            还没有评论
          </Label>
          {first && (
            <Tap
              style={{
                paddingVertical: 7,
                paddingHorizontal: 14,
                backgroundColor: c.card,
                borderRadius: 18,
              }}
              onPress={() => read(first)}
            >
              <Label size={12} bold>
                去文章聊聊 ›
              </Label>
            </Tap>
          )}
        </View>
      )}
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
  if (!q.data)
    return q.error ? (
      <Wait error={q.error} retry={q.refetch} />
    ) : (
      <View style={{ flex: 1, backgroundColor: c.card }}>
        <StoreHeader />
        <Back />
        <View className="p-4 gap-4">
          <Skeleton immediate style={{ height: 19, width: 94 }} />
          <Skeleton immediate style={{ height: 106, borderRadius: 14 }} />
          <Skeleton immediate style={{ height: 18, width: 98 }} />
          <Skeleton immediate style={{ height: 112, borderRadius: 14 }} />
        </View>
      </View>
    );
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
      <Back />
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
            <ProductLine
              single={groups.length === 1}
              {...item}
              shop={d}
              selected={selected}
              pick={pick}
            />
          ) : item.kind === "section" ? (
            <Section s={item.s} />
          ) : item.kind === "related" ? (
            <Related d={d} />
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
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Back />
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
                height: p.cover ? width * 0.8 : 96,
                backgroundColor: "#472C1F",
              }}
            >
              {p.cover && <Photo uri={p.cover} ratio={0.8} />}
            </View>
            <View
              style={{
                backgroundColor: c.card,
                borderRadius: 20,
                marginHorizontal: 12,
                marginTop: -26,
                marginBottom: 12,
                padding: 18,
                gap: 9,
              }}
            >
              <View className="flex-row items-center gap-2">
                <Label bold size={12} color={c.gold}>
                  {p.category}
                </Label>
                <Label muted size={12} lines={1} style={{ flex: 1 }}>
                  · {p.shopName}
                </Label>
              </View>
              <Label size={21} bold>
                {p.name}
              </Label>
              <Label size={24} bold color={orange}>
                {price(p)}
              </Label>
              {!!p.summary && (
                <Label muted size={14} style={{ lineHeight: 22 }}>
                  {p.summary}
                </Label>
              )}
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
    </View>
  );
}
