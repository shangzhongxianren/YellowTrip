import React, { useState, useEffect, useMemo, useRef } from "react";
import { AppState, View, StyleSheet, ScrollView } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
import { createMMKV } from "react-native-mmkv";
import { useQuery } from "@tanstack/react-query";
import { MinePlacement, type Slide } from "@yellow-trip/contract/schemas";
import { api, apiOrigin } from "../api/client";
import { useTripNav } from "../navigation";
import type { horizontalPager } from "../screens/Home/helpers/pager";
import { NetworkImage } from "./NetworkImage";
import { Skeleton } from "./Skeleton";
import { Tap, Label } from "./index";

type Slot = "home" | "mine";
const cache = createMMKV({ id: "yellow-trip.banners" });
const keyFor = (slot: Slot) => apiOrigin + "." + slot;
function read(slot: Slot) {
  try {
    const raw = cache.getString(keyFor(slot));
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Date.now() - data.savedAt > 86400000) return;
    return MinePlacement.parse(data);
  } catch {
    return undefined;
  }
}
function list(data?: ReturnType<typeof MinePlacement.parse>) {
  return (data?.ads ?? (data?.ad ? [data.ad] : [])).filter((ad) => ad.enabled);
}
function warm(url: string) {
  return Image.prefetch(url, "memory-disk").catch(() => false);
}
function useBanners(slot: Slot) {
  return useQuery({
    queryKey: ["shop-banners", apiOrigin, slot],
    initialData: () => read(slot),
    initialDataUpdatedAt: 0,
    staleTime: 60000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const data = await (slot === "home"
        ? api.homeBanner(signal)
        : api.mineAd(signal));
      const ads = list(data);
      if (!ads.length) {
        if (!signal.aborted) cache.remove(keyFor(slot));
        return data;
      }
      const [first, ...rest] = ads;
      const ready = await warm(first.mediaUrl);
      if (signal.aborted) throw Error("cancelled");
      if (!ready) {
        // A transient CDN failure should not replace the last working creative.
        if (read(slot)) throw Error("横幅图片加载失败");
      } else
        cache.set(
          keyFor(slot),
          JSON.stringify({ ...data, savedAt: Date.now() }),
        );
      for (const ad of rest) void warm(ad.mediaUrl);
      return data;
    },
  });
}
export function useWarmBanners() {
  useBanners("mine");
  useBanners("home");
  useEffect(() => {
    for (const slot of ["mine", "home"] as const) {
      const first = list(read(slot))[0];
      if (first) void warm(first.mediaUrl);
    }
  }, []);
}

type Pager = ReturnType<typeof horizontalPager>;
function Creative({
  ad,
  home,
  fail,
}: {
  ad: Slide;
  home: boolean;
  fail: () => void;
}) {
  const nav = useTripNav();
  const [ready, show] = useState(false);
  return (
    <Tap
      accessibilityLabel={home ? "首页广告，进入店铺" : "我的页广告，进入店铺"}
      disabled={!ready}
      onPress={() =>
        nav.push("Shop", { shopId: ad.shopId, coverTone: ad.coverTone })
      }
      style={{ flex: 1 }}
    >
      <NetworkImage
        uri={ad.mediaUrl}
        style={StyleSheet.absoluteFill}
        onDisplay={() => show(true)}
        onError={fail}
      />
      {ready && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            right: 8,
            bottom: 8,
            borderRadius: 4,
            paddingHorizontal: 5,
            paddingVertical: 1,
            backgroundColor: "#271C14BA",
          }}
        >
          <Label size={10} color="white">
            广告
          </Label>
        </View>
      )}
    </Tap>
  );
}
function Carousel({
  ads,
  swipe,
  active,
  fail,
}: {
  ads: Slide[];
  swipe: Pager;
  active: boolean;
  fail: (url: string) => void;
}) {
  const [width, measure] = useState(0),
    [index, select] = useState(0),
    [drag, setDrag] = useState(false);
  const scroll = useRef<ScrollView>(null);
  // The outer pages mirror the opposite end so both seams scroll one page.
  const pages = [ads[ads.length - 1], ...ads, ads[0]];
  function settle(offset: number) {
    const page = Math.round(offset / width);
    const current = (page + ads.length - 1) % ads.length;
    select(current);
    if (page !== current + 1)
      scroll.current?.scrollTo({ x: (current + 1) * width, animated: false });
  }
  const focused = useIsFocused(),
    reduce = useReducedMotion();
  const gesture = useMemo(
    () => Gesture.Native().blocksExternalGesture(swipe),
    [swipe],
  );
  useEffect(() => {
    if (!width || !focused || !active || reduce || drag) return;
    const timer = setInterval(() => {
      if (AppState.currentState !== "active") return;
      scroll.current?.scrollTo({ x: width * (index + 2), animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [index, ads.length, width, focused, active, reduce, drag]);
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        measure(w);
        if (width && width !== w)
          scroll.current?.scrollTo({ x: (index + 1) * w, animated: false });
      }}
    >
      {width > 0 && (
        <GestureDetector gesture={gesture}>
          <ScrollView
            ref={scroll}
            contentOffset={{ x: width, y: 0 }}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            bounces={false}
            onScrollBeginDrag={() => setDrag(true)}
            onScrollEndDrag={() => setDrag(false)}
            onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}
          >
            {pages.map((ad, page) => (
              <View
                key={page}
                style={{ width, height: "100%" }}
                accessibilityElementsHidden={page !== index + 1}
                importantForAccessibility={
                  page === index + 1 ? "auto" : "no-hide-descendants"
                }
              >
                <Creative ad={ad} home fail={() => fail(ad.mediaUrl)} />
              </View>
            ))}
          </ScrollView>
        </GestureDetector>
      )}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: 7,
          alignSelf: "center",
          flexDirection: "row",
          gap: 4,
          backgroundColor: "#0004",
          paddingHorizontal: 6,
          paddingVertical: 4,
          borderRadius: 10,
        }}
      >
        {ads.map((ad, i) => (
          <View
            key={ad.mediaUrl}
            style={{
              width: i === index ? 13 : 5,
              height: 5,
              borderRadius: 4,
              backgroundColor: i === index ? "#FDD803" : "#FFFFFF85",
            }}
          />
        ))}
      </View>
    </View>
  );
}
export function ShopBanner({
  slot,
  children,
  swipe,
  active = true,
}: {
  slot: Slot;
  children?: React.ReactNode;
  swipe?: Pager;
  active?: boolean;
}) {
  const nav = useTripNav();
  const home = slot === "home";
  const { data, isPending, dataUpdatedAt } = useBanners(slot);
  const [errors, setErrors] = useState<{ stamp: number; urls: string[] }>({
    stamp: 0,
    urls: [],
  });
  const failed = errors.stamp === dataUpdatedAt ? errors.urls : [];
  const ads = list(data).filter((ad) => !failed.includes(ad.mediaUrl));
  const fail = (url: string) =>
    setErrors((s) => ({
      stamp: dataUpdatedAt,
      urls: [...(s.stamp === dataUpdatedAt ? s.urls : []), url],
    }));
  if (!isPending && !ads.length)
    return home ? null : (
      <Tap
        accessibilityLabel="查看足迹"
        onPress={() => nav.push("StoreFavorites", { history: true })}
        style={{
          marginHorizontal: 10,
          borderRadius: 16,
          overflow: "hidden",
          padding: 18,
          minHeight: 108,
          justifyContent: "center",
        }}
      >
        {children}
      </Tap>
    );
  return (
    <View
      style={{
        marginHorizontal: home ? 0 : 10,
        aspectRatio: 10 / 3,
        borderRadius: 16,
        overflow: "hidden",
        alignSelf: "stretch",
      }}
    >
      {isPending ? (
        <Skeleton immediate style={{ flex: 1 }} />
      ) : home && swipe && ads.length > 1 ? (
        <Carousel
          key={JSON.stringify(ads.map((a) => a.mediaUrl))}
          ads={ads}
          swipe={swipe}
          active={active}
          fail={fail}
        />
      ) : (
        <Creative
          key={ads[0].mediaUrl}
          ad={ads[0]}
          home={home}
          fail={() => fail(ads[0].mediaUrl)}
        />
      )}
    </View>
  );
}
