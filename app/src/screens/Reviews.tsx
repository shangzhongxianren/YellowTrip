import Animated, {
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  cancelAnimation,
  withTiming,
  withRepeat,
} from "react-native-reanimated";
import React from "react";
import { View, Alert } from "react-native";
import { CommentMedia, MentionText } from "../components/CommentMedia";
import { Star, Heart, Bookmark, Headset, PenLine } from "lucide-react-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type * as S from "@yellow-trip/contract/schemas";
import { useUI } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { guard, useAuthStore } from "../auth/store";
import { reviewOptions } from "../queries/store";
import { api } from "../api/client";
import { Tap, Label, Avatar, yellow, heartColor } from "../components";
import { Skeleton } from "../components/Skeleton";
const accent = "#E9AB00";
export function useReviews(target: S.ReviewTarget) {
  const uid = useAuthStore((s) => s.session?.userId);
  return useInfiniteQuery(reviewOptions(target, uid));
}
type ReviewQuery = ReturnType<typeof useReviews>;
export function Favorite({
  target,
  saved,
  heart = false,
}: {
  heart?: boolean;
  target: S.ReviewTarget;
  saved?: boolean;
}) {
  const Glyph = heart ? Heart : Bookmark;
  const cache = useQueryClient();
  const toggle = useMutation({
    mutationFn: () => api.favorite(target.shopId, target.itemId, !saved),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({
          queryKey: ["reviews", target.shopId, undefined, target.itemId],
        }),
        cache.invalidateQueries({ queryKey: ["store-favorites"] }),
      ]);
    },
    onError: () => Alert.alert("收藏更新失败", "请稍后重试"),
  });
  return (
    <Tap
      accessibilityLabel={saved ? "取消收藏" : "收藏"}
      disabled={toggle.isPending || saved === undefined}
      onPress={async () => {
        if (await guard()) toggle.mutate();
      }}
      hitSlop={5}
      style={{
        position: "absolute",
        right: 12,
        top: 9,
        // Card hearts sit above the cover but below the sticky category bar.
        zIndex: heart ? 1 : 10,
        width: 36,
        height: 36,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: heart ? "#FFFFFFF2" : "#191512AE",
        borderRadius: 20,
      }}
    >
      <Glyph
        size={heart ? 19 : 20}
        strokeWidth={1.75}
        color={
          heart ? (saved ? heartColor : "#191B20") : saved ? yellow : "white"
        }
        fill={saved ? (heart ? heartColor : yellow) : "transparent"}
      />
    </Tap>
  );
}
export function Stars({ value }: { value: number }) {
  return (
    <View
      className="flex-row gap-1 items-center"
      accessibilityLabel={value + " 星"}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={14}
          fill={star <= Math.round(value) ? accent : "#D9D2C4"}
          color="transparent"
        />
      ))}
    </View>
  );
}
function useWriteReview(target: S.ReviewTarget, name: string) {
  const nav = useTripNav();
  return async () => {
    if ((await guard()) && nav.isFocused())
      nav.push("WriteReview", { target, name });
  };
}
export function ReviewTitle({
  q,
  target,
  name,
}: {
  q: ReviewQuery;
  target: S.ReviewTarget;
  name: string;
}) {
  const write = useWriteReview(target, name);
  const p = q.data?.pages[0],
    { c } = useUI();
  return (
    <Tap
      onPress={write}
      accessibilityLabel="撰写评价"
      className="flex-row items-center gap-2 px-4 py-5"
      style={{ borderTopWidth: 8, borderColor: c.soft, marginTop: 16 }}
    >
      <Label bold size={17}>
        评价{p?.total ? " · " + p.total : ""}
      </Label>
      <View style={{ flex: 1 }} />
      {!!p?.rating && (
        <>
          <Stars value={p.rating} />
          <Label bold size={18} color={c.gold}>
            {p.rating.toFixed(1)}
          </Label>
        </>
      )}
      <PenLine size={16} color={c.gold} />
    </Tap>
  );
}
const reviewFrame = {
  flexDirection: "row",
  gap: 12,
  marginHorizontal: 16,
  borderBottomWidth: 1,
  paddingTop: 10,
  paddingBottom: 20,
  marginBottom: 8,
} as const;
const photoSide = (width: number) => Math.floor((width - 84) / 3);
function ReviewPlaceholder({ photos = false }: { photos?: boolean }) {
  const { c, width } = useUI();
  return (
    <View style={[reviewFrame, { borderColor: c.line }]}>
      <Skeleton immediate style={{ width: 32, height: 32, borderRadius: 16 }} />
      <View className="flex-1 gap-2">
        <View
          className="flex-row justify-between items-center"
          style={{ height: 20 }}
        >
          <Skeleton
            immediate
            style={{ height: 13, width: photos ? "32%" : "24%" }}
          />
          <Skeleton immediate style={{ height: 10, width: "19%" }} />
        </View>
        <View className="flex-row gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} size={14} color="transparent" fill={c.line} />
          ))}
        </View>
        <View className="justify-center" style={{ height: 46, gap: 11 }}>
          <Skeleton
            immediate
            style={{ height: 12, width: photos ? "94%" : "83%" }}
          />
          <Skeleton
            immediate
            style={{ height: 12, width: photos ? "65%" : "47%" }}
          />
        </View>
        {photos && (
          <View className="flex-row" style={{ gap: 4 }}>
            {[1, 2, 3].map((i) => (
              <Skeleton
                key={i}
                immediate
                style={{
                  width: photoSide(width),
                  aspectRatio: 1,
                  borderRadius: 15,
                }}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
function ReviewSkeleton({ more }: { more: boolean }) {
  const alpha = useSharedValue(0),
    reduced = useReducedMotion();
  React.useEffect(() => {
    const timer = setTimeout(() => {
      alpha.value = 1;
      if (!reduced)
        alpha.value = withRepeat(withTiming(0.56, { duration: 850 }), -1, true);
    }, 300);
    return () => {
      clearTimeout(timer);
      cancelAnimation(alpha);
    };
  }, [alpha, reduced]);
  const pulse = useAnimatedStyle(() => ({ opacity: alpha.value }));
  return (
    <Animated.View
      testID={more ? "review-more-loading" : "review-loading"}
      style={pulse}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {!more && <ReviewPlaceholder photos />}
      <ReviewPlaceholder />
    </Animated.View>
  );
}
export function ReviewFooter({ q }: { q: ReviewQuery }) {
  return q.isError ? (
    <Tap
      className="p-5 items-center"
      onPress={() =>
        void (q.isFetchNextPageError ? q.fetchNextPage() : q.refetch())
      }
    >
      <Label muted>评价加载失败，点击重试</Label>
    </Tap>
  ) : q.isPending || q.isFetchingNextPage ? (
    <ReviewSkeleton more={q.isFetchingNextPage} />
  ) : !q.data?.pages[0].items.length ? (
    <View className="items-center p-6">
      <Label muted>还没有评价，分享你的体验吧</Label>
    </View>
  ) : (
    <View style={{ height: 20 }} />
  );
}
export function ReviewBar({
  target,
  name,
}: {
  target: S.ReviewTarget;
  name: string;
}) {
  const { c } = useUI(),
    { bottom } = useSafeAreaInsets(),
    write = useWriteReview(target, name);
  const nav = useTripNav(),
    cache = useQueryClient();
  const open = useMutation({
    mutationFn: () => api.chat({ type: "open", shopId: target.shopId }),
    onSuccess: ({ id }) => {
      void cache.invalidateQueries({ queryKey: ["chats"] });
      if (nav.isFocused()) nav.push("Chat", { id, productId: target.itemId });
    },
    onError: (e) => Alert.alert("暂时无法咨询", e.message),
  });
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 10,
        paddingHorizontal: 16,
        paddingTop: 9,
        paddingBottom: bottom + 9,
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderColor: c.line,
      }}
    >
      {!target.sectionId && (
        <Tap
          accessibilityLabel="在线咨询"
          disabled={open.isPending}
          style={{
            height: 44,
            flex: 1,
            backgroundColor: c.soft,
            borderRadius: 22,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
          onPress={async () => {
            if ((await guard()) && nav.isFocused()) open.mutate();
          }}
        >
          <Headset size={18} color={c.ink} />
          <Label bold>在线咨询</Label>
        </Tap>
      )}
      <Tap
        onPress={write}
        className="flex-1 flex-row gap-2 items-center justify-center"
        style={{
          height: 44,
          borderRadius: 24,
          backgroundColor: yellow,
          boxShadow: c.glow,
        }}
      >
        <PenLine size={17} color="#201A0C" />
        <Label bold color="#201A0C">
          写评价
        </Label>
      </Tap>
    </View>
  );
}
export function ReviewCard({ item }: { item: S.Review }) {
  const { c } = useUI();
  return (
    <View style={[reviewFrame, { borderColor: c.line }]}>
      <Avatar uri={item.author.avatarUrl} size={32} />
      <View className="flex-1 gap-2">
        <View className="flex-row items-center gap-2">
          <Label lines={1} style={{ flex: 1 }} bold>
            {item.author.nickname}
          </Label>
          <Label muted size={11}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Label>
        </View>
        {!!item.score && <Stars value={item.score} />}
        {!!item.productName && (
          <View
            className="self-start px-2 py-1 rounded-full"
            style={{ backgroundColor: c.sage }}
          >
            <Label size={12} color={c.leaf} lines={1}>
              商品 · {item.productName}
            </Label>
          </View>
        )}
        <Label variant="review">
          <MentionText item={item} />
        </Label>
        <CommentMedia item={item} />
      </View>
    </View>
  );
}
