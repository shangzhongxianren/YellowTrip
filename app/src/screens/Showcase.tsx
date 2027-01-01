import { PullFrame, usePullRefresh } from "../components/PullRefresh";
import { FeedSkeleton, RowSkeleton } from "../components/Skeleton";
import { PageHeader, EmptyState } from "../components/AccountUI";
import { ChevronRight, Users } from "lucide-react-native";
import { useVisit } from "../history";
import { useBodyPaint } from "../monitoring/Page";
import {
  Favorite,
  ReviewBar,
  ReviewTitle,
  ReviewFooter,
  ReviewCard,
  useReviews,
} from "./Reviews";
import { CoverPanel } from "../components/CoverPanel";
import { AnimatedLegendList } from "@legendapp/list/reanimated";
import type { LegendListRef } from "@legendapp/list/react-native";
import Animated, {
  useSharedValue,
  useAnimatedReaction,
  useDerivedValue,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ItemDiscussion } from "./ItemDiscussion";
import React, { useState } from "react";
import { View, Linking, Alert } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import { productOptions, shopOptions, useOpenProduct } from "../queries/store";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
  heartColor,
  yellow,
} from "../components";
import { Skeleton } from "../components/Skeleton";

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
  compact = false,
  query,
}: {
  compact?: boolean;
  query: {
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: () => void;
  };
}) {
  const { bottom } = useSafeAreaInsets();
  if (query.isFetchingNextPage)
    return compact ? (
      <RowSkeleton kind="person" />
    ) : (
      <FeedSkeleton single={false} inset={6} />
    );
  return (
    <View className="items-center py-4" style={{ marginBottom: bottom }}>
      {query.isFetchNextPageError ? (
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
export function Tile({
  post,
  location = false,
}: {
  post: S.Card;
  location?: boolean;
}) {
  const open = useRead();
  const { c } = useUI();
  return (
    <Tap
      accessibilityLabel={location ? (post.placeName ?? post.title) : undefined}
      onPress={() => open(post)}
      style={{
        margin: 6,
        flex: 1,
        overflow: "hidden",
        borderRadius: 14,
        backgroundColor: c.card,
      }}
    >
      <View style={{ aspectRatio: 1 }}>
        <Photo uri={post.cover.url} />
        {location && post.placeName && (
          <View
            className="absolute bottom-2 left-2 rounded-lg px-2 py-1 flex-row items-center gap-1"
            style={{ backgroundColor: "#0E12169C", maxWidth: "55%" }}
          >
            <Icon name="pin" size={12} color="white" />
            <Label size={11} lines={1} color="white" style={{ flexShrink: 1 }}>
              {post.placeName}
            </Label>
          </View>
        )}
        <View
          className="absolute bottom-2 right-2 rounded-lg px-2 py-1 flex-row items-center gap-1"
          style={{ backgroundColor: "#0E12169C" }}
        >
          <Icon
            name="heart"
            size={13}
            color={post.viewer.liked ? "none" : "white"}
            fill={post.viewer.liked ? heartColor : "none"}
          />
          <Label size={12} color="white">
            {post.likeCount}
          </Label>
        </View>
      </View>
      <Label variant="card" lines={2} style={{ margin: 10 }}>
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
  const motion = usePullRefresh(q, topic);
  useBodyPaint("Topic", q.dataUpdatedAt);
  if (!q.data) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <PageHeader title={"#" + topic} />
      <PullFrame motion={motion}>
        <LegendList
          {...motion.list}
          style={{ backgroundColor: c.feed }}
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6 }}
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
      </PullFrame>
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
      style={{
        backgroundColor: c.card,
        padding: 15,
        marginHorizontal: 18,
        marginTop: 12,
        borderRadius: 16,
        gap: 12,
      }}
    >
      <Tap
        className="flex-row items-center gap-2"
        onPress={() => nav.push("Person", { userId: m.author.id })}
      >
        <Avatar uri={m.author.avatarUrl} size={32} />
        <Label bold style={{ flex: 1 }}>
          {m.author.nickname}
        </Label>
        <Label muted size={12}>
          {m.createdAt.slice(0, 10)}
        </Label>
      </Tap>
      <Tap className="flex-row gap-3" onPress={() => read(post)}>
        <View className="flex-1 gap-2">
          <Label size={15}>
            {m.replyTo ? "回复 " + m.replyTo.nickname + " · " : ""}
            {m.mentions?.map((p) => "@" + p.nickname + " ")}
            {m.content}
            {m.images?.length && m.content !== "[图片]"
              ? " · " + m.images.length + " 张图片"
              : ""}
          </Label>
          <Label muted lines={1} size={12}>
            来自《{post.title}》
          </Label>
        </View>
        <View
          className="rounded-2xl overflow-hidden"
          style={{ width: 66, height: 66 }}
        >
          <Photo uri={post.cover.url} />
        </View>
      </Tap>
    </View>
  );
}
export function Empty({ text }: { text: string }) {
  return <EmptyState text={text} />;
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
  const motion = usePullRefresh(q, tab);
  useBodyPaint("Connections", q.dataUpdatedAt);
  if (!q.data) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <PageHeader title={tab === "fans" ? "粉丝" : "关注"} />
      <PullFrame motion={motion}>
        <LegendList
          {...motion.list}
          style={{ backgroundColor: c.feed }}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: 20 }}
          data={q.data.pages.flatMap((p) => p.items)}
          keyExtractor={(i) => i.id}
          estimatedItemSize={72}
          onEndReached={() => {
            if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
          }}
          renderItem={({ item }) => (
            <Tap
              onPress={() => navigation.push("Person", { userId: item.id })}
              className="gap-3 flex-row items-center"
              style={{
                marginHorizontal: 18,
                marginTop: 10,
                padding: 14,
                borderRadius: 16,
                backgroundColor: c.card,
              }}
            >
              <Avatar size={44} uri={item.avatarUrl} />
              <Label bold style={{ flex: 1 }}>
                {item.nickname}
              </Label>
              <ChevronRight size={18} color={c.sub} />
            </Tap>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Users}
              text={tab === "fans" ? "暂无粉丝" : "暂未关注任何人"}
            />
          }
          ListFooterComponent={<End query={q} compact />}
        />
      </PullFrame>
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
  p: S.Store["products"][number];
  first: boolean;
  id: string;
};
function ProductLine({
  single,
  shop,
  p,
  first,
}: { single: boolean; shop: S.Store } & ProductRow) {
  const { c } = useUI(),
    openProduct = useOpenProduct();
  return (
    <View style={{ marginLeft: single ? 0 : "23%" }}>
      {!single && first && (
        <View
          style={{
            height: 35,
            paddingHorizontal: 12,
            justifyContent: "center",
          }}
        >
          <Label lines={1} size={14} bold>
            {p.category}
          </Label>
        </View>
      )}
      <View className="px-3 pb-4">
        {p && (
          <Tap
            key={p.id}
            className="flex-row gap-3 items-start"
            style={
              single
                ? {
                    backgroundColor: c.soft,
                    borderRadius: 18,
                    padding: 10,
                    marginHorizontal: 4,
                    alignItems: "center",
                  }
                : undefined
            }
            onPress={() => openProduct(shop.shopId, p.id)}
          >
            <View
              className="overflow-hidden rounded-2xl items-center justify-center"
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
                <Label style={{ flexShrink: 1 }} variant="card" lines={2}>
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
                <Label variant="excerpt" lines={2}>
                  {p.summary}
                </Label>
              )}
              <Label color={c.gold} size={17} bold>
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
  shopId,
  s,
  i,
}: {
  shopId: string;
  s: S.SectionBlock;
  i: S.SectionBlock["items"][number];
}) {
  const nav = useTripNav();
  const { width, c } = useUI(),
    hero = s.kind === "feature",
    portrait = s.kind === "team",
    gallery = s.kind === "gallery",
    solo = !hero && s.items.length === 1;
  return (
    <Tap
      onPress={() =>
        nav.push("Block", { shopId, sectionId: s.id, itemId: i.id })
      }
      accessibilityLabel={"查看" + i.name}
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
          backgroundColor: portrait ? c.sage : c.honey,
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
          <Label bold color={portrait ? c.leaf : c.gold} size={30}>
            {i.name.slice(0, 1)}
          </Label>
        )}
        {!!i.tag && (
          <View
            className="absolute top-2 left-2 rounded-full px-2 py-1"
            style={{
              backgroundColor: portrait ? "#253D32DE" : "#FFF0BB",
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
        <Label variant="card">{i.name}</Label>
        {!!i.description && <Label variant="excerpt">{i.description}</Label>}
      </View>
    </Tap>
  );
}
function Section({ s, shopId }: { s: S.SectionBlock; shopId: string }) {
  const { width } = useUI();
  return (
    <View>
      <SectionTitle text={s.title} />
      {s.items.length === 1 ? (
        <View style={{ marginHorizontal: 16 }}>
          <SectionTile shopId={shopId} s={s} i={s.items[0]!} />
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
              <SectionTile shopId={shopId} s={s} i={item} />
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
function StoreHeader({ d, preview }: { d?: S.Store; preview: Routes["Shop"] }) {
  return (
    <View>
      <CoverPanel
        uri={d ? d.cover : preview.cover}
        storedTone={
          d?.coverTone ??
          (!d || d.cover === preview.cover ? preview.coverTone : undefined)
        }
        loading={!d}
      >
        {d ? (
          <>
            <View className="flex-row items-center gap-3">
              <Label color="white" variant="headline" style={{ flex: 1 }}>
                {d.name}
              </Label>
              <View
                style={{
                  borderRadius: 8,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  backgroundColor: "#FFFFFF20",
                  maxWidth: "42%",
                }}
              >
                <Label color="#FFE3A3" size={12} lines={1} bold>
                  {d.category}
                </Label>
              </View>
            </View>
            <View
              className="flex-row items-center flex-wrap gap-2"
              style={{ marginTop: 7, marginBottom: 12 }}
            >
              {d.rating !== null && (
                <Label bold size={14} color="#FFCB79">
                  ★ {d.rating.toFixed(1)}
                </Label>
              )}
              {!!d.hours && (
                <Label color="#FFFFFFCC" size={12}>
                  {d.hours}
                </Label>
              )}
              {d.rating === null && !d.hours && !!d.posts.length && (
                <Label color="#FFFFFFCC" size={12}>
                  {d.posts.length} 篇相关动态
                </Label>
              )}
              <Label color="#FFFFFFCC" size={12}>
                · {d.comments} 条评价
              </Label>
            </View>
            {!!d.intro && (
              <Label
                color="white"
                style={{ marginBottom: 12 }}
                variant="summary"
              >
                {d.intro}
              </Label>
            )}
            <Tap
              accessibilityLabel={"在地图查看 " + (d.address || d.name)}
              className="flex-row items-center gap-2"
              style={{
                borderTopWidth: 1,
                borderColor: "#FFFFFF28",
                minHeight: 38,
                paddingTop: 5,
              }}
              onPress={() =>
                void Linking.openURL(d.maps).catch(() =>
                  Alert.alert("暂时无法打开地图"),
                )
              }
            >
              <Icon name="pin" size={16} color="#FFFFFFCE" />
              <Label color="white" size={13} style={{ flex: 1 }}>
                {d.address || d.name}
              </Label>
              <View
                className="flex-row items-center gap-1 rounded-full"
                style={{
                  backgroundColor: "#FFFFFF20",
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                }}
              >
                <Label color="white" bold size={12}>
                  地图
                </Label>
                <Label color="white" size={13}>
                  ↗
                </Label>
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
      </CoverPanel>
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
                backgroundColor: c.sage,
                padding: 10,
                borderRadius: 19,
                alignItems: "center",
              }}
              onPress={() => read(first)}
            >
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 14,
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
                      borderRadius: 18,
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
    </View>
  );
}
const pin = 54;
type RailProps = {
  list: React.RefObject<LegendListRef | null>;
  scroll: SharedValue<number>;
  atEnd: SharedValue<boolean>;
  groups: string[];
  offsets: number[];
  railH: number;
  end: number;
};
const RailContext = React.createContext<RailProps | null>(null);
// The moving rail travels with the actual scroll content. While pinned, the
// viewport copy stays at a constant position. Neither chases JS scroll events.
function CatalogScroll({
  children,
  ...props
}: React.ComponentPropsWithRef<typeof Animated.ScrollView> & {
  children?: React.ReactNode;
}) {
  const rail = React.useContext(RailContext);
  return (
    <Animated.ScrollView {...props}>
      {children}
      {rail && <CategoryRail {...rail} />}
    </Animated.ScrollView>
  );
}
function CategoryRail({
  pinned = false,
  scroll,
  atEnd,
  groups,
  offsets,
  railH,
  end,
  list,
}: RailProps & { pinned?: boolean }) {
  const { c } = useUI(),
    count = groups.length,
    start = offsets[0],
    rail = React.useRef<LegendListRef>(null);
  const [selected, pick] = useState(0);
  const update = React.useCallback(
    (current: number) => {
      pick(current);
      if (count * 46 > railH)
        void rail.current?.scrollToIndex({
          index: current,
          viewPosition: 0.5,
          animated: false,
        });
    },
    [count, railH],
  );
  const phase = useDerivedValue(() =>
    scroll.value + pin < start ? 0 : scroll.value + pin > end - railH ? 2 : 1,
  );
  const railStyle = useAnimatedStyle(() => {
    const visible = (phase.value === 1) === pinned;
    return {
      opacity: visible ? 1 : 0,
      pointerEvents: visible ? ("auto" as const) : ("none" as const),
      transform: [
        { translateY: !pinned && phase.value === 2 ? end - railH - start : 0 },
      ],
    };
  });
  useAnimatedReaction(
    () => {
      let current = count - 1;
      if (!atEnd.value)
        while (current > 0 && offsets[current] > scroll.value + pin + 12)
          current--;
      return current;
    },
    (next, prev) => {
      if (next !== prev) scheduleOnRN(update, next);
    },
  );
  return (
    <Animated.View
      testID={pinned ? "rail-pinned" : "rail-inline"}
      style={[
        {
          position: "absolute",
          top: pinned ? pin : start,
          left: 0,
          width: "23%",
          height: railH,
          backgroundColor: c.soft,
          borderTopRightRadius: 12,
          borderBottomRightRadius: 12,
          overflow: "hidden",
        },
        railStyle,
      ]}
    >
      <LegendList
        ref={rail}
        nestedScrollEnabled
        data={groups}
        extraData={selected}
        keyExtractor={(i) => i}
        estimatedItemSize={46}
        scrollEnabled={count * 46 > railH}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <Tap
            accessibilityState={{ selected: index === selected }}
            style={{
              height: 46,
              paddingHorizontal: 7,
              justifyContent: "center",
              borderLeftWidth: 3,
              borderColor: index === selected ? yellow : "transparent",
              backgroundColor: index === selected ? c.honey : c.soft,
            }}
            onPress={() => {
              void list.current?.scrollToOffset({
                offset: Math.max(0, offsets[index] - pin),
                animated: true,
              });
            }}
          >
            <Label
              size={13}
              bold={index === selected}
              muted={index !== selected}
              lines={2}
            >
              {item}
            </Label>
          </Tap>
        )}
      />
    </Animated.View>
  );
}
export function Shop({ route }: StackScreenProps<Routes, "Shop">) {
  const [start, setStart] = useState(0);
  const list = React.useRef<LegendListRef>(null),
    scroll = useSharedValue(0),
    atEnd = useSharedValue(false);
  const sharedValues = React.useMemo(
    () => ({ scrollOffset: scroll, isAtEnd: atEnd }),
    [scroll, atEnd],
  );
  const { height, size, fontScale } = useUI();
  const rowH = Math.max(112, size(118) * Math.max(1, fontScale));
  const { shopId } = route.params,
    { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const comments = useReviews({ shopId });
  const q = useInfiniteQuery(shopOptions(shopId, uid));
  useBodyPaint("Shop", q.dataUpdatedAt);
  const d = q.data?.pages[0];
  useVisit(d);
  const { rows, groups, positions } = React.useMemo(() => {
    const grouped = new Map<string, ProductRow["p"][]>();
    for (const p of d?.products ?? []) {
      const g = grouped.get(p.category);
      if (g) g.push(p);
      else grouped.set(p.category, [p]);
    }
    const offsets: number[] = [];
    const rows: (
      | ProductRow
      | { kind: "section"; s: S.SectionBlock; id: string }
      | { kind: "related"; id: string }
      | { kind: "comment"; review: S.Review; id: string }
    )[] = [];
    for (const items of grouped.values()) {
      offsets.push(rows.length * rowH + offsets.length * 35);
      items.forEach((p, i) =>
        rows.push({ kind: "product", p, first: i === 0, id: "p:" + p.id }),
      );
    }
    for (const s of d?.sections ?? [])
      rows.push({ kind: "section", s, id: "s:" + s.id });
    rows.push({ kind: "related", id: "related" });
    for (const page of comments.data?.pages ?? [])
      for (const review of page.items)
        rows.push({ kind: "comment", review, id: "m:" + review.id });

    return { rows, groups: [...grouped.keys()], positions: offsets };
  }, [d, comments.data, rowH]);
  const offsets = React.useMemo(
    () => positions.map((y) => start + y),
    [positions, start],
  );
  const count = groups.length;
  const railH = Math.min(count * 46, Math.max(92, height * 0.56));
  const end =
    start + rowH * (q.data?.pages[0].products.length ?? 0) + 35 * count;
  if (!d)
    return q.error ? (
      <Wait error={q.error} retry={q.refetch} />
    ) : (
      <View style={{ flex: 1, backgroundColor: c.card }}>
        <StoreHeader preview={route.params} />
        <Back />
        <View className="p-4 gap-4">
          <Skeleton immediate style={{ height: 19, width: 94 }} />
          <Skeleton immediate style={{ height: 106, borderRadius: 14 }} />
          <Skeleton immediate style={{ height: 18, width: 98 }} />
          <Skeleton immediate style={{ height: 112, borderRadius: 14 }} />
        </View>
      </View>
    );
  const railProps =
    count > 1 && start > 0
      ? { list, groups, offsets, scroll, atEnd, railH, end }
      : null;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <Back />
      <Favorite target={{ shopId }} saved={comments.data?.pages[0].saved} />
      <RailContext.Provider value={railProps}>
        <AnimatedLegendList
          ref={list}
          sharedValues={sharedValues}
          renderScrollComponent={(props) => <CatalogScroll {...props} />}
          getFixedItemSize={(r) =>
            r.kind === "product" && count > 1
              ? rowH + (r.first ? 35 : 0)
              : undefined
          }
          extraData={comments.data}
          data={rows}
          keyExtractor={(i) => i.id}
          estimatedItemSize={144}
          onEndReached={() => {
            if (
              comments.hasNextPage &&
              !comments.isFetching &&
              !comments.isError
            )
              void comments.fetchNextPage();
          }}
          ListHeaderComponent={
            <View onLayout={(e) => setStart(e.nativeEvent.layout.height)}>
              <StoreHeader d={d} preview={route.params} />
            </View>
          }
          renderItem={({ item }) =>
            item.kind === "product" ? (
              <ProductLine single={groups.length === 1} {...item} shop={d} />
            ) : item.kind === "section" ? (
              <Section s={item.s} shopId={shopId} />
            ) : item.kind === "related" ? (
              <>
                <Related d={d} />
                <ReviewTitle q={comments} target={{ shopId }} name={d.name} />
              </>
            ) : (
              <ReviewCard item={item.review} />
            )
          }
          ListFooterComponent={<ReviewFooter q={comments} />}
        />
      </RailContext.Provider>
      {railProps && <CategoryRail {...railProps} pinned />}
      <ReviewBar name={d.name} target={{ shopId }} />
    </View>
  );
}
export function Product({ route }: StackScreenProps<Routes, "Product">) {
  const { shopId, productId } = route.params,
    { c } = useUI();
  const cache = useQueryClient();
  const uid = useAuthStore((s) => s.session?.userId);
  const q = useQuery({
    ...productOptions(shopId, productId),
    // Placeholder data is observer-only: the summary cannot mark a detail fresh.
    placeholderData: () => {
      const shop = cache.getQueryData(shopOptions(shopId, uid).queryKey)
        ?.pages[0];
      const item = shop?.products.find((p) => p.id === productId);
      return shop && item
        ? { ...item, shopId, shopName: shop.name, blocks: [] }
        : undefined;
    },
  });
  useBodyPaint("Product", q.dataUpdatedAt);
  const p = q.data;
  useVisit(q.isPlaceholderData ? undefined : p);
  if (!p) return <Wait error={q.error} retry={q.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Back />
      <ItemDiscussion
        shopId={shopId}
        itemId={productId}
        loadingBody={q.isPlaceholderData}
        name={p.name}
        blocks={p.blocks}
        header={
          <CoverPanel uri={p.cover} ratio={0.8}>
            <View style={{ gap: 8 }}>
              <View className="flex-row items-center gap-2">
                <Label bold size={12} color="#FFE9AC">
                  {p.category}
                </Label>
                <Label
                  color="#FFFFFFCF"
                  size={12}
                  lines={1}
                  style={{ flex: 1 }}
                >
                  · {p.shopName}
                </Label>
              </View>
              <Label color="white" variant="headline">
                {p.name}
              </Label>
              <Label variant="price" color="#FFE290">
                {price(p)}
              </Label>
              {!!p.summary && (
                <Label color="#FFFFFFED" variant="summary">
                  {p.summary}
                </Label>
              )}
            </View>
          </CoverPanel>
        }
      />
    </View>
  );
}

export function Block({ route }: StackScreenProps<Routes, "Block">) {
  const { shopId, itemId, sectionId } = route.params;
  const uid = useAuthStore((s) => s.session?.userId),
    { c } = useUI();
  const q = useInfiniteQuery(shopOptions(shopId, uid));
  useBodyPaint("Block", q.dataUpdatedAt);
  const shop = q.data?.pages[0],
    section = shop?.sections.find((s) => s.id === sectionId),
    i = section?.items.find((entry) => entry.id === itemId);
  if (!i || !section || !shop)
    return (
      <Wait
        error={q.error ?? (shop ? new Error("内容已下架") : null)}
        retry={q.refetch}
      />
    );
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <Back />
      <ItemDiscussion
        {...route.params}
        name={i.name}
        blocks={i.blocks}
        header={
          i.layout === "article" ? (
            <View
              style={{
                paddingTop: 62,
                paddingHorizontal: 18,
                paddingBottom: 8,
              }}
            >
              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    width: 20,
                    height: 4,
                    borderRadius: 1,
                    backgroundColor: yellow,
                  }}
                />
                <Label variant="meta" muted style={{ flex: 1 }}>
                  {shop.name} · {section.title}
                </Label>
              </View>
              <Label variant="title" style={{ marginTop: 10 }}>
                {i.name}
              </Label>
              {!!i.description && (
                <Label variant="lead" style={{ marginTop: 10 }}>
                  {i.description}
                </Label>
              )}
              {!!i.image && (
                <View
                  style={{
                    marginTop: 18,
                    aspectRatio: 1.72,
                    overflow: "hidden",
                    borderRadius: 12,
                  }}
                >
                  <Photo uri={i.image} ratio={1 / 1.72} />
                </View>
              )}
            </View>
          ) : (
            <CoverPanel uri={i.image} ratio={0.83}>
              <View className="gap-2">
                <Label size={12} color="#FFF0BD">
                  {shop.name} · {section.title}
                </Label>
                <View className="flex-row items-center gap-3">
                  <Label variant="headline" color="white" style={{ flex: 1 }}>
                    {i.name}
                  </Label>
                  {!!i.tag && (
                    <Label bold color="#FFE290">
                      {i.tag}
                    </Label>
                  )}
                </View>
                {!!i.description && (
                  <Label variant="summary" color="#FFFFFFED">
                    {i.description}
                  </Label>
                )}
              </View>
            </CoverPanel>
          )
        }
      />
    </View>
  );
}
