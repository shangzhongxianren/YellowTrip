import React from "react";
import { View, StyleSheet } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Flower2, MapPin, Star } from "lucide-react-native";
import { api } from "../api/client";
import { useAuthStore } from "../auth/store";
import { Label, Tap } from "../components";
import { NetworkImage } from "../components/NetworkImage";
import { useUI } from "../hooks/useUI";
import { Favorite, useReviews } from "./Reviews";
function ShopHeart({ id }: { id: string }) {
  const uid = useAuthStore((s) => s.session?.userId);
  const favorites = useInfiniteQuery({
    queryKey: ["store-favorites", uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.favorites(pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled: !!uid,
    staleTime: 30000,
  });
  const saved = favorites.data?.pages.some((p) =>
    p.items.some((i) => i.shopId === id && !i.productId),
  );
  if (uid && !saved && (favorites.hasNextPage || favorites.isError))
    return <LookupHeart id={id} />;
  return <Favorite heart target={{ shopId: id }} saved={uid ? saved : false} />;
}
function LookupHeart({ id }: { id: string }) {
  const q = useReviews({ shopId: id });
  return (
    <Favorite heart target={{ shopId: id }} saved={q.data?.pages[0].saved} />
  );
}

export function LargeCard({
  id,
  title,
  tag,
  cover,
  scene,
  rating,
  address,
  details,
  merchantLink,
  onDisplay,
  onPress,
}: {
  id: string;
  title: string;
  tag: string;
  cover: string;
  scene?: number;
  rating: number | null;
  address: string;
  details?: React.ReactNode;
  merchantLink?: React.ReactNode;
  onDisplay?: () => void;
  onPress: () => void;
}) {
  const { c } = useUI();
  return (
    <View
      style={{
        marginHorizontal: 18,
        marginBottom: 20,
        paddingBottom: merchantLink ? 10 : 18,
        borderBottomWidth: 1,
        borderColor: c.line,
        backgroundColor: c.card,
      }}
    >
      <Tap accessibilityLabel={"查看" + title} onPress={onPress}>
        <View
          style={{
            width: "100%",
            aspectRatio: merchantLink ? 1.93 : 2.09,
            borderRadius: 16,
            overflow: "hidden",
            backgroundColor: c.sage,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {scene ? (
            <Image
              source={scene}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <NetworkImage
              uri={cover}
              style={{
                ...StyleSheet.absoluteFillObject,
                alignItems: "center",
                justifyContent: "center",
              }}
              fallback={<Flower2 color={c.leaf} size={42} />}
              onDisplay={onDisplay}
            />
          )}
          <View
            style={{
              position: "absolute",
              left: 12,
              bottom: 12,
              backgroundColor: "#101318AD",
              borderRadius: 7,
              paddingHorizontal: 9,
              paddingVertical: 5,
              maxWidth: "85%",
            }}
          >
            <Label size={12} lines={1} color="white">
              {tag}
            </Label>
          </View>
        </View>
        <View style={{ marginTop: 12, gap: 5 }}>
          <View className="flex-row items-center" style={{ gap: 7 }}>
            <Label bold size={18} lines={2} style={{ flexShrink: 1 }}>
              {title}
            </Label>
            <View
              className="flex-row items-center"
              style={{ marginLeft: "auto", gap: 3 }}
            >
              <Star size={15} fill="#F9BE12" color="#F9BE12" />
              <Label
                size={rating === null ? 12 : 15}
                muted={rating === null}
                bold={rating !== null}
              >
                {rating?.toFixed(1) ?? "暂无评分"}
              </Label>
            </View>
          </View>
          {details ?? <Address address={address} />}
        </View>
      </Tap>
      {merchantLink}
      <ShopHeart id={id} />
    </View>
  );
}
function Address({ address }: { address: string }) {
  const { c } = useUI();
  return (
    <View className="flex-row items-center" style={{ gap: 5 }}>
      <MapPin size={14} color={c.sub} />
      <Label muted size={13} lines={1} style={{ flex: 1 }}>
        {address}
      </Label>
    </View>
  );
}
