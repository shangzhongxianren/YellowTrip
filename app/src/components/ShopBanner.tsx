import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { useTripNav } from "../navigation";
import { NetworkImage } from "./NetworkImage";
import { Tap, Label } from "./index";

export function ShopBanner({
  slot,
  children,
}: {
  slot: "home" | "mine";
  children?: React.ReactNode;
}) {
  const nav = useTripNav();
  const home = slot === "home";
  const { data, isError } = useQuery({
    queryKey: [home ? "home-banner" : "mine-ad"],
    queryFn: ({ signal }) =>
      home ? api.homeBanner(signal) : api.mineAd(signal),
    staleTime: 60000,
    retry: false,
  });
  const [failed, fail] = useState<string>();
  const [shown, show] = useState<string>();
  const ad = data?.ad;
  if (isError || !ad?.enabled || failed === ad.mediaUrl)
    return home ? null : (
      <Tap
        accessibilityLabel="查看足迹"
        onPress={() => nav.push("StoreFavorites", { history: true })}
        style={{
          marginHorizontal: 10,
          borderRadius: 13,
          overflow: "hidden",
          padding: 18,
          minHeight: 108,
          justifyContent: "center",
        }}
      >
        {children}
      </Tap>
    );
  const ready = shown === ad.mediaUrl;
  return (
    <Tap
      accessibilityLabel={home ? "首页广告，进入店铺" : "我的页广告，进入店铺"}
      disabled={!ready}
      onPress={() =>
        nav.push("Shop", { shopId: ad.shopId, coverTone: ad.coverTone })
      }
      style={{
        marginHorizontal: home ? 0 : 10,
        aspectRatio: 10 / 3,
        borderRadius: 13,
        overflow: "hidden",
        alignSelf: "stretch",
      }}
    >
      <NetworkImage
        uri={ad.mediaUrl}
        style={StyleSheet.absoluteFill}
        immediate
        onDisplay={() => show(ad.mediaUrl)}
        onError={() => fail(ad.mediaUrl)}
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
            backgroundColor: "#0009",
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
