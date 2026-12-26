import Animated, {
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  cancelAnimation,
  withTiming,
  withRepeat,
} from "react-native-reanimated";
import React, { useState } from "react";
import { View, Modal, Alert } from "react-native";
import { Image } from "expo-image";
import {
  Star,
  Bookmark,
  X,
  ChevronRight,
  ChevronLeft,
  PenLine,
} from "lucide-react-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { LegendList } from "@legendapp/list/react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type * as S from "@yellow-trip/contract/schemas";
import { useUI } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { guard, useAuthStore } from "../auth/store";
import { api } from "../api/client";
import { Tap, Label, Avatar, Photo, yellow } from "../components";
import { Skeleton } from "../components/Skeleton";
const accent = "#F0B500";
export function useReviews(target: S.ReviewTarget) {
  const uid = useAuthStore((s) => s.session?.userId);
  return useInfiniteQuery({
    queryKey: ["reviews", target.shopId, target.sectionId, target.itemId, uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.reviews(target, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
}
type ReviewQuery = ReturnType<typeof useReviews>;
export function Favorite({
  target,
  saved,
}: {
  target: S.ReviewTarget;
  saved?: boolean;
}) {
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
        zIndex: 10,
        width: 36,
        height: 36,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#191512AE",
        borderRadius: 20,
      }}
    >
      <Bookmark
        size={20}
        color={saved ? yellow : "white"}
        fill={saved ? yellow : "transparent"}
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
          fill={star <= Math.round(value) ? accent : "#D6D5D4"}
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
                  borderRadius: 10,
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
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingTop: 9,
        paddingBottom: bottom + 9,
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderColor: c.line,
      }}
    >
      <Tap
        onPress={write}
        className="flex-row gap-2 items-center justify-center"
        style={{ height: 44, borderRadius: 24, backgroundColor: yellow }}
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
  const { c, width } = useUI(),
    [index, show] = useState(-1),
    images = item.images ?? [],
    side = photoSide(width);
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
            className="self-start px-2 py-1 rounded-md"
            style={{ backgroundColor: c.soft }}
          >
            <Label size={12} muted lines={1}>
              商品 · {item.productName}
            </Label>
          </View>
        )}
        <Label size={15} style={{ lineHeight: 23 }}>
          {item.content}
        </Label>
        {!!images.length && (
          <View className="flex-row flex-wrap" style={{ gap: 4 }}>
            {images.map((uri, i) => (
              <Tap
                key={i}
                accessibilityLabel={"查看评价照片 " + (i + 1)}
                onPress={() => show(i)}
                style={{
                  width: images.length === 1 ? side * 2 : side,
                  aspectRatio: 1,
                  borderRadius: 10,
                  overflow: "hidden",
                  backgroundColor: c.soft,
                }}
              >
                <Photo uri={uri} />
              </Tap>
            ))}
          </View>
        )}
      </View>
      {index >= 0 && (
        <Modal visible transparent onRequestClose={() => show(-1)}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#0A0909",
              justifyContent: "center",
            }}
          >
            <Tap
              accessibilityLabel="关闭大图"
              onPress={() => show(-1)}
              style={{ flex: 1 }}
            >
              <Image
                source={{ uri: images[index] }}
                contentFit="contain"
                style={{ flex: 1 }}
              />
            </Tap>
            <Tap
              style={{
                position: "absolute",
                top: 48,
                right: 20,
                backgroundColor: "#222B",
                padding: 10,
                borderRadius: 30,
              }}
              onPress={() => show(-1)}
            >
              <X color="white" />
            </Tap>
            <View
              className="flex-row items-center justify-center gap-6"
              style={{ paddingBottom: 36 }}
            >
              <Tap
                disabled={index === 0}
                onPress={() => show(index - 1)}
                className="p-3"
              >
                <ChevronLeft color="white" />
              </Tap>
              <Label color="white">
                {index + 1} / {images.length}
              </Label>
              <Tap
                disabled={index === images.length - 1}
                onPress={() => show(index + 1)}
                className="p-3"
              >
                <ChevronRight color="white" />
              </Tap>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
export function StoreFavorites() {
  const nav = useTripNav(),
    { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const q = useInfiniteQuery({
    queryKey: ["store-favorites", uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.favorites(pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled: !!uid,
  });
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <View className="flex-row items-center p-4 gap-3">
        <Tap
          hitSlop={10}
          accessibilityLabel="返回"
          onPress={() => nav.goBack()}
        >
          <ChevronLeft color={c.ink} />
        </Tap>
        <Label bold size={18}>
          收藏的商家与商品
        </Label>
      </View>
      <LegendList
        data={q.data?.pages.flatMap((p) => p.items) ?? []}
        keyExtractor={(i) => i.shopId + ":" + i.productId}
        estimatedItemSize={96}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching && !q.isError)
            void q.fetchNextPage();
        }}
        renderItem={({ item: i }) => (
          <Tap
            onPress={() =>
              i.productId
                ? nav.push("Product", {
                    shopId: i.shopId,
                    productId: i.productId,
                  })
                : nav.push("Shop", { shopId: i.shopId })
            }
            className="flex-row gap-3 items-center p-4"
          >
            <View
              style={{
                width: 68,
                height: 68,
                borderRadius: 12,
                overflow: "hidden",
                backgroundColor: c.soft,
              }}
            >
              {i.cover && <Photo uri={i.cover} />}
            </View>
            <View className="flex-1 gap-1">
              <Label bold>{i.name}</Label>
              <Label muted size={12}>
                {i.productId ? "商品 · " + i.shopName : "商家"}
              </Label>
            </View>
            <ChevronRight color={c.sub} size={18} />
          </Tap>
        )}
        ListFooterComponent={
          q.isError ? (
            <Tap onPress={() => void q.refetch()} className="p-5">
              <Label>加载失败，点击重试</Label>
            </Tap>
          ) : q.isFetching ? (
            <Skeleton immediate style={{ height: 68, margin: 16 }} />
          ) : !q.data?.pages[0].items.length ? (
            <Label muted style={{ textAlign: "center", marginTop: 70 }}>
              还没有收藏的商家或商品
            </Label>
          ) : null
        }
      />
    </View>
  );
}
