import { useBodyPaint } from "../monitoring/Page";
import React, { useState, useRef } from "react";
import { Alert, View, StyleSheet } from "react-native";
import { AnimatedLegendList } from "@legendapp/list/reanimated";
import type { LegendListRef } from "@legendapp/list/react-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { StackScreenProps } from "@react-navigation/stack";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  useReducedMotion,
  withRepeat,
  cancelAnimation,
} from "react-native-reanimated";
import type * as S from "@yellow-trip/contract/schemas";
import { useTrip } from "../store";
import { useUI } from "../hooks/useUI";
import { api, regionLocale } from "../api/client";
import { guard, useAuthStore } from "../auth/store";
import type { Routes } from "../navigation";
import {
  OfficialBadge,
  Portrait,
  Label,
  Tap,
  Button,
  Photo,
  yellow,
} from "../components";
import { Skeleton } from "../components/Skeleton";
import { Back, Tile, ReviewRow, Empty, End } from "./Showcase";

const tabs = ["posts", "likes", "comments"] as const;
type Tab = (typeof tabs)[number];
const navHeight = 54,
  tabHeight = 48;
export function Placeholder({ comments }: { comments: boolean }) {
  const { c } = useUI(),
    alpha = useSharedValue(1),
    reduced = useReducedMotion();
  React.useEffect(() => {
    if (!reduced)
      alpha.value = withRepeat(withTiming(0.54, { duration: 750 }), -1, true);
    return () => cancelAnimation(alpha);
  }, [alpha, reduced]);
  const pulse = useAnimatedStyle(() => ({ opacity: alpha.value }));
  return (
    <Animated.View
      testID="activity-loading"
      style={[{ paddingHorizontal: comments ? 20 : 10 }, pulse]}
    >
      {comments
        ? [0, 1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{
                paddingVertical: 20,
                borderBottomWidth: 1,
                borderColor: c.line,
                gap: 12,
              }}
            >
              <View className="flex-row items-center gap-2">
                <Skeleton
                  immediate
                  style={{ width: 32, height: 32, borderRadius: 16 }}
                />
                <Skeleton
                  immediate
                  style={{ width: i % 2 ? 74 : 100, height: 12 }}
                />
                <View className="flex-1" />
                <Skeleton immediate style={{ width: 55, height: 9 }} />
              </View>
              <View className="flex-row gap-3">
                <View className="flex-1 gap-2">
                  <Skeleton immediate style={{ width: "95%", height: 12 }} />
                  <Skeleton
                    immediate
                    style={{ width: i % 2 ? "60%" : "78%", height: 12 }}
                  />
                  <Skeleton
                    immediate
                    style={{ width: "41%", height: 10, marginTop: 7 }}
                  />
                </View>
                <Skeleton
                  immediate
                  style={{ width: 62, height: 62, borderRadius: 18 }}
                />
              </View>
            </View>
          ))
        : [0, 1, 2].map((row) => (
            <View key={row} className="flex-row">
              {[0, 1].map((i) => (
                <View
                  key={i}
                  style={{
                    margin: 4,
                    flex: 1,
                    borderRadius: 23,
                    overflow: "hidden",
                    backgroundColor: c.soft,
                  }}
                >
                  <Skeleton
                    immediate
                    style={{
                      aspectRatio: 0.86,
                      width: "100%",
                      borderRadius: 0,
                    }}
                  />
                  <View style={{ margin: 10, gap: 7 }}>
                    <Skeleton immediate style={{ height: 12, width: "90%" }} />
                    <Skeleton
                      immediate
                      style={{
                        height: 11,
                        width: (row + i) % 2 ? "48%" : "69%",
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          ))}
    </Animated.View>
  );
}
export function useActivity(id: string, tab: Tab, enabled = true) {
  const uid = useAuthStore((s) => s.session?.userId);
  return useInfiniteQuery({
    queryKey: ["person", id, uid, regionLocale, tab],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.person(id, tab, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
}
export function Person({
  route,
  navigation,
}: StackScreenProps<Routes, "Person">) {
  const { userId } = route.params,
    { width, c, fontScale } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const [tab, pick] = useState<Tab>("posts"),
    cache = useQueryClient();
  // Keep the source of the hero subscribed, even while another tab is fetching.
  const posts = useActivity(userId, "posts");
  const other = useActivity(
    userId,
    tab === "posts" ? "likes" : tab,
    tab !== "posts",
  );
  const q = tab === "posts" ? posts : other;
  useBodyPaint("Person", q.dataUpdatedAt);
  const d = posts.data?.pages[0],
    a = d?.author;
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
  const list = useRef<LegendListRef>(null);
  const large = useTrip((s) => s.large);
  const textScale = fontScale * (large ? 1.2 : 1);
  const expanded = Math.round(
    Math.min(264, Math.max(232, width * 0.6)) + Math.max(0, textScale - 1) * 58,
  );
  const range = expanded - navHeight,
    scroll = useSharedValue(0),
    reduced = useReducedMotion();
  const collapse = useDerivedValue(() =>
    Math.min(1, Math.max(0, scroll.value / range)),
  );
  const cover = useAnimatedStyle(() => ({
    height: expanded + 18 - range * collapse.value,
  }));
  const shade = useAnimatedStyle(() => ({
    opacity: 0.53 + 0.29 * collapse.value,
  }));
  const portrait = useAnimatedStyle(() => ({
    transform: [
      { translateX: 16 * collapse.value },
      { translateY: -72 * collapse.value },
      { scale: 1 - 0.52 * collapse.value },
    ],
  }));
  const title = useAnimatedStyle(() => ({
    width: width - 112 - 74 * collapse.value,
    transform: [
      { translateX: -7 * collapse.value },
      { translateY: -61 * collapse.value },
      { scale: 1 - 0.23 * collapse.value },
    ],
  }));
  const badge = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - 2 * collapse.value),
  }));
  const stats = useAnimatedStyle(() => ({
    pointerEvents: collapse.value > 0.4 ? ("none" as const) : ("auto" as const),
    opacity: Math.max(0, 1 - 2.5 * collapse.value),
    transform: [{ translateY: -range * collapse.value }],
  }));
  const action = useAnimatedStyle(() => ({
    transform: [
      { translateY: -(expanded - 69) * collapse.value },
      { translateX: 10 * collapse.value },
      { scale: 1 - 0.15 * collapse.value },
    ],
  }));
  const strip = useAnimatedStyle(() => ({
    transform: [{ translateY: -range * collapse.value }],
    borderTopLeftRadius: 30 * (1 - collapse.value),
    borderTopRightRadius: 30 * (1 - collapse.value),
  }));
  const active = useSharedValue(0);
  const indicator = useAnimatedStyle(() => ({
    transform: [{ translateX: (width / 3) * active.value }],
  }));
  function select(next: Tab) {
    if (next === tab) return;
    if (scroll.value > range)
      list.current?.scrollToOffset({ offset: range, animated: false });
    active.value = withTiming(tabs.indexOf(next), {
      duration: reduced ? 0 : 170,
    });
    pick(next);
  }
  const step = tab === "comments" ? 1 : 2;
  const sharedValues = React.useMemo(
    () => ({ scrollOffset: scroll }),
    [scroll],
  );
  const rows = React.useMemo(() => {
    const entries = q.data?.pages.flatMap((p) => p.items) ?? [];
    const rows: S.Activity[][] = [];
    for (let i = 0; i < entries.length; i += step)
      rows.push(entries.slice(i, i + step));
    return rows;
  }, [q.data, step]);
  const [height, measure] = useState(0);
  return (
    <View
      style={{ flex: 1, backgroundColor: c.card }}
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
    >
      <AnimatedLegendList
        ref={list}
        testID="profile-list"
        sharedValues={sharedValues}
        scrollEventThrottle={16}
        maintainVisibleContentPosition={false}
        showsVerticalScrollIndicator={false}
        data={rows}
        estimatedItemSize={step === 1 ? 146 : 246}
        keyExtractor={(row) =>
          tab + ":" + (row[0].comment?.id ?? row[0].post.id)
        }
        contentContainerStyle={{ minHeight: height + range + 2 }}
        ListHeaderComponent={
          <View style={{ height: expanded + tabHeight + 4 }} />
        }
        renderItem={({ item }) =>
          item[0].comment ? (
            <ReviewRow item={item[0]} />
          ) : (
            <View style={{ flexDirection: "row", paddingHorizontal: 8 }}>
              {item.map((x) => (
                <Tile post={x.post} key={x.post.id} />
              ))}
              {item.length === 1 && <View style={{ flex: 1, margin: 6 }} />}
            </View>
          )
        }
        ListEmptyComponent={
          q.isPending ? (
            <Placeholder comments={tab === "comments"} />
          ) : q.error ? (
            <View className="p-6 items-center">
              <Label muted>{q.error.message}</Label>
              <Button label="重试" onPress={() => q.refetch()} />
            </View>
          ) : (
            <Empty
              text={
                tab === "posts"
                  ? "暂无动态"
                  : tab === "likes"
                    ? "还没有点赞的动态"
                    : "还没有评论"
              }
            />
          )
        }
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
        }}
        ListFooterComponent={<End query={q} />}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: 0,
            width: "100%",
            overflow: "hidden",
            backgroundColor: d ? "#39322D" : "#B7B19F",
          },
          cover,
        ]}
      >
        <View style={{ width, height: expanded + 18 }}>
          {d?.cover && <Photo uri={d.cover} ratio={(expanded + 18) / width} />}
        </View>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "#201A13" },
            shade,
          ]}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        testID="profile-portrait"
        style={[
          {
            position: "absolute",
            left: 20,
            top: 66,
            width: 66,
            height: 66,
            borderRadius: 33,
            padding: 2,
            backgroundColor: "#FFF5D9ED",
          },
          portrait,
        ]}
      >
        {a ? (
          <Portrait name={a.nickname} uri={a.avatarUrl} size={62} />
        ) : (
          <Skeleton
            immediate
            style={{ width: 62, height: 62, borderRadius: 31 }}
          />
        )}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: 73,
            left: 100,
            width: width - 112,
            transformOrigin: "left center",
          },
          title,
        ]}
      >
        {a ? (
          <Label
            variant="headline"
            color="white"
            bold
            lines={1}
            style={{ maxWidth: width - 124 }}
          >
            {a.nickname}
          </Label>
        ) : (
          <Skeleton
            immediate
            style={{ height: 19, width: 115, marginTop: 4 }}
          />
        )}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: 100,
            top: 116 + Math.max(0, textScale - 1) * 40,
          },
          badge,
        ]}
      >
        {!a ? (
          <Skeleton immediate style={{ width: 48, height: 14 }} />
        ) : a.badge === "官方" ? (
          <OfficialBadge />
        ) : (
          <Label color="#FFF0CB" size={12}>
            {[a.badge, a.cityName].filter(Boolean).join(" · ")}
          </Label>
        )}
      </Animated.View>
      <Animated.View
        style={[
          {
            position: "absolute",
            left: 16,
            top: expanded - 65,
            flexDirection: "row",
            gap: width < 360 ? 9 : 16,
          },
          stats,
        ]}
      >
        {(["fans", "following", "likes"] as const).map((k, i) => {
          const val = d ? (
            <>
              <Label bold size={19} color="white">
                {d[k]}
              </Label>
              <Label size={11} color="#FFFAF1">
                {["粉丝", "关注", "获赞"][i]}
              </Label>
            </>
          ) : (
            <>
              <Skeleton immediate style={{ width: 30, height: 15 }} />
              <Skeleton
                immediate
                style={{ width: 24, height: 9, marginTop: 7 }}
              />
            </>
          );
          return k === "likes" || !d ? (
            <View key={k} style={{ minWidth: 44, alignItems: "center" }}>
              {val}
            </View>
          ) : (
            <Tap
              key={k}
              style={{ minWidth: 44, minHeight: 44, alignItems: "center" }}
              onPress={() => navigation.push("Connections", { userId, tab: k })}
            >
              {val}
            </Tap>
          );
        })}
      </Animated.View>
      {uid !== userId && (
        <Animated.View
          testID="profile-follow"
          style={[
            { position: "absolute", right: 18, top: expanded - 64 },
            action,
          ]}
        >
          {d ? (
            <Button
              size="sm"
              label={d.isFollowing ? "已关注" : "＋ 关注"}
              variant={d.isFollowing ? "secondary" : "primary"}
              loading={follow.isPending}
              onPress={async () => {
                if (await guard()) follow.mutate();
              }}
            />
          ) : (
            <Skeleton
              immediate
              style={{ width: 78, height: 31, borderRadius: 18, marginTop: 6 }}
            />
          )}
        </Animated.View>
      )}
      <Animated.View
        testID="profile-tabs"
        style={[
          {
            position: "absolute",
            top: expanded,
            left: 0,
            right: 0,
            height: tabHeight,
            backgroundColor: c.card,
            flexDirection: "row",
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderColor: c.line,
          },
          strip,
        ]}
      >
        {tabs.map((t, i) => (
          <Tap
            key={t}
            disabled={!d}
            accessibilityState={{ selected: t === tab }}
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            onPress={() => select(t)}
          >
            {d ? (
              <Label size={15} bold={tab === t} muted={tab !== t}>
                {["动态", "点赞", "评论 " + d.comments][i]}
              </Label>
            ) : (
              <Skeleton immediate style={{ height: 13, width: 34 }} />
            )}
          </Tap>
        ))}
        <Animated.View
          style={[
            {
              position: "absolute",
              bottom: 2,
              left: width / 6 - 12,
              width: 24,
              height: 3,
              borderRadius: 2,
              backgroundColor: yellow,
            },
            indicator,
          ]}
        />
      </Animated.View>
      <Back />
    </View>
  );
}
