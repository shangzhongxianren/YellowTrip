import React, { useState } from "react";
import {
  View,
  TextInput,
  Modal,
  Pressable,
  ScrollView,
  Keyboard,
  BackHandler,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flower2,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react-native";
import type {
  Venue,
  ServiceFilter,
  ServiceLabel,
} from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { useAuthStore } from "../auth/store";
import { Label, Tap, yellow } from "../components";
import { NetworkImage } from "../components/NetworkImage";
import { usePrimeCover } from "../components/CoverPanel";
import { useUI, onYellow } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { Favorite, useReviews } from "./Reviews";

import scene1 from "../../assets/spa/1.jpg";
import scene2 from "../../assets/spa/2.jpg";
import scene3 from "../../assets/spa/3.jpg";
import scene4 from "../../assets/spa/4.jpg";
import scene5 from "../../assets/spa/5.jpg";

export const massageCategory = "按摩足疗";

export function MassageTitle({ back }: { back: () => void }) {
  const { c } = useUI();
  const focused = useIsFocused();
  React.useEffect(() => {
    if (!focused) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [focused, back]);
  return (
    <View
      style={{
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: c.card,
      }}
    >
      <Tap
        accessibilityLabel="返回首页"
        onPress={back}
        hitSlop={5}
        style={{
          position: "absolute",
          left: 16,
          borderRadius: 20,
          backgroundColor: c.soft,
          padding: 9,
        }}
      >
        <ChevronLeft size={20} color={c.ink} />
      </Tap>
      <Label bold size={17}>
        按摩
      </Label>
    </View>
  );
}

// Only the original demo logos need landscape artwork. Respect merchant replacements.
const scenes = new Map<string, number>([
  ["https://yellow-trip-admin-dev.pages.dev/spa-1.jpg", scene1],
  ["https://yellow-trip-admin-dev.pages.dev/spa-2.jpg", scene2],
  ["https://yellow-trip-admin-dev.pages.dev/spa-3.jpg", scene3],
  ["https://yellow-trip-admin-dev.pages.dev/spa-4.jpg", scene4],
  ["https://yellow-trip-admin-dev.pages.dev/spa-5.jpg", scene5],
]);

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

export function MassageCard({
  shop,
  categories,
}: {
  shop: Venue;
  categories: ServiceLabel[];
}) {
  const { c } = useUI(),
    nav = useTripNav(),
    prime = usePrimeCover();
  const first = shop.products[0];
  const tag =
    categories.find((x) => x.source === first?.category)?.title ??
    first?.category ??
    massageCategory;
  const scene =
    shop.id.startsWith("demo-spa-") && shop.cover
      ? scenes.get(shop.cover)
      : undefined;
  const price = shop.products.reduce(
    (min, p) =>
      p.currency === first.currency ? Math.min(min, p.priceMinor) : min,
    first?.priceMinor,
  );
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginBottom: 14,
        backgroundColor: c.soft,
        borderRadius: 15,
        overflow: "hidden",
      }}
    >
      <Tap
        accessibilityLabel={"查看" + shop.name}
        onPress={() =>
          nav.push("Shop", {
            shopId: shop.id,
            cover: shop.cover,
            coverTone: shop.coverTone,
          })
        }
      >
        <View
          style={{
            width: "100%",
            aspectRatio: 2.12,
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
              uri={shop.cover || first?.cover || ""}
              style={{
                ...StyleSheet.absoluteFillObject,
                alignItems: "center",
                justifyContent: "center",
              }}
              fallback={<Flower2 color={c.leaf} size={42} />}
              onDisplay={() => {
                if (shop.cover && !shop.coverTone) prime(shop.cover);
              }}
            />
          )}
        </View>
        <View style={{ paddingHorizontal: 11, paddingVertical: 9, gap: 4 }}>
          <View className="flex-row items-center" style={{ gap: 7 }}>
            <Label bold size={17} lines={1} style={{ flexShrink: 1 }}>
              {shop.name}
            </Label>
            <View
              style={{
                backgroundColor: c.line,
                borderRadius: 12,
                paddingHorizontal: 8,
                paddingVertical: 2,
                maxWidth: "31%",
              }}
            >
              <Label size={11} lines={1} color={c.body}>
                {tag}
              </Label>
            </View>
            <View
              className="flex-row items-center"
              style={{ marginLeft: "auto", gap: 3 }}
            >
              <Star size={15} fill="#F9BE12" color="#F9BE12" />
              <Label
                size={shop.rating === null ? 12 : 15}
                muted={shop.rating === null}
                bold={shop.rating !== null}
              >
                {shop.rating?.toFixed(1) ?? "暂无评分"}
              </Label>
            </View>
          </View>
          <View className="flex-row items-center" style={{ gap: 5 }}>
            <Clock3 size={14} color={c.body} />
            <Label size={13} lines={1} style={{ flex: 1 }}>
              {shop.hours || "营业时间未提供"}
            </Label>
            {first && (
              <Label size={13} color={c.gold} bold>
                {first.currency === "CNY" ? "¥" : first.currency + " "}
                {price / 100} 起
              </Label>
            )}
          </View>
          <View className="flex-row items-center" style={{ gap: 5 }}>
            <MapPin size={14} color={c.sub} />
            <Label muted size={13} lines={1} style={{ flex: 1 }}>
              {shop.address || shop.area}
            </Label>
          </View>
        </View>
      </Tap>
      <ShopHeart id={shop.id} />
    </View>
  );
}

type Props = {
  filter: ServiceFilter;
  categories: ServiceLabel[];
  areas: { id: string; name: string }[];
  city: string;
  chooseCity?: () => void;
  input: string;
  type: (s: string) => void;
  apply: (patch: Partial<ServiceFilter>) => void;
  sorts: Record<string, string>;
  budgets: Record<string, string>;
};
export function MassageSearch({
  filter,
  categories,
  areas,
  city,
  chooseCity,
  input,
  type,
  apply,
  sorts,
  budgets,
}: Props) {
  const { c, size } = useUI();
  const { bottom } = useSafeAreaInsets();
  const [draft, edit] = useState<ServiceFilter>();
  const close = () => edit(undefined);
  const groups = [
    {
      key: "service",
      name: "服务分类",
      choices: [["", "全部"], ...categories.map((x) => [x.source, x.title])],
    },
    {
      key: "area",
      name: "区域",
      choices: [["", "全部区域"], ...areas.map((a) => [a.id, a.name])],
    },
    { key: "sort", name: "排序", choices: Object.entries(sorts) },
    {
      key: "budget",
      name: "价格",
      choices: [["", "不限价格"], ...Object.entries(budgets)],
    },
  ] as const;
  const selected = groups.filter(
    (g) => filter[g.key] && !(g.key === "sort" && filter.sort === "rating"),
  );
  const search = () => apply({ q: input.trim() || undefined });
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: 14,
        gap: 10,
      }}
    >
      <View
        className="flex-row items-center"
        style={{
          backgroundColor: c.soft,
          minHeight: 50,
          borderRadius: 26,
          paddingLeft: 14,
          paddingRight: 3,
          gap: 9,
        }}
      >
        <Tap accessibilityLabel="搜索" onPress={search} hitSlop={9}>
          <Search size={19} color={c.sub} />
        </Tap>
        <TextInput
          accessibilityLabel="搜索按摩商家或项目"
          value={input}
          onChangeText={type}
          onSubmitEditing={search}
          placeholder="搜索商家或项目"
          placeholderTextColor={c.sub}
          returnKeyType="search"
          maxLength={80}
          style={{
            minWidth: 0,
            flex: 1,
            fontSize: size(15),
            color: c.ink,
            padding: 0,
          }}
        />
        {!!(input || filter.q) && (
          <Tap
            accessibilityLabel="清除搜索"
            hitSlop={6}
            onPress={() => {
              type("");
              apply({ q: undefined });
            }}
          >
            <X size={18} color={c.sub} />
          </Tap>
        )}
        <Tap
          accessibilityLabel="筛选分类"
          onPress={() => {
            Keyboard.dismiss();
            edit(filter);
          }}
          style={{
            backgroundColor: selected.length ? yellow : c.card,
            padding: 12,
            borderRadius: 23,
          }}
        >
          <SlidersHorizontal
            color={selected.length ? onYellow : c.ink}
            size={20}
          />
        </Tap>
      </View>
      {!!selected.length && (
        <View className="flex-row flex-wrap" style={{ gap: 6 }}>
          {selected.map((g) => (
            <Tap
              key={g.key}
              onPress={() => apply({ [g.key]: undefined })}
              accessibilityLabel={"清除" + g.name}
              className="flex-row items-center"
              style={{
                gap: 3,
                paddingHorizontal: 10,
                paddingVertical: 6,
                backgroundColor: c.honey,
                borderRadius: 18,
              }}
            >
              <Label size={12} color={c.gold}>
                {g.choices.find(([id]) => id === filter[g.key])?.[1] ??
                  filter[g.key]}
              </Label>
              <X size={13} color={c.gold} />
            </Tap>
          ))}
        </View>
      )}
      {draft && (
        <Modal transparent animationType="fade" onRequestClose={close}>
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "#15131366",
            }}
          >
            <Pressable
              accessibilityLabel="关闭筛选"
              style={StyleSheet.absoluteFill}
              onPress={close}
            />
            <View
              style={{
                backgroundColor: c.card,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                maxHeight: "88%",
                paddingHorizontal: 20,
                paddingBottom: bottom + 14,
              }}
            >
              <View
                className="flex-row items-center justify-between"
                style={{ paddingVertical: 17 }}
              >
                <Label size={19} bold>
                  筛选
                </Label>
                {chooseCity && (
                  <Tap
                    onPress={() => {
                      close();
                      chooseCity();
                    }}
                    accessibilityLabel="选择服务城市"
                    className="flex-row items-center"
                    style={{ gap: 4 }}
                  >
                    <MapPin size={15} color={c.sub} />
                    <Label>{city}</Label>
                    <ChevronRight size={16} color={c.sub} />
                  </Tap>
                )}
                <Tap hitSlop={10} accessibilityLabel="取消筛选" onPress={close}>
                  <X size={20} color={c.ink} />
                </Tap>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {groups.map(({ key, name, choices }) => (
                  <View key={key} style={{ gap: 10, marginBottom: 20 }}>
                    <Label bold size={15}>
                      {name}
                    </Label>
                    <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                      {choices.map(([value, title]) => {
                        const active =
                          (draft[key] ?? (key === "sort" ? "rating" : "")) ===
                          value;
                        return (
                          <Tap
                            key={value}
                            accessibilityState={{ selected: active }}
                            onPress={() =>
                              edit({ ...draft, [key]: value || undefined })
                            }
                            style={{
                              borderRadius: 22,
                              paddingVertical: 10,
                              paddingHorizontal: 15,
                              backgroundColor: active ? c.honey : c.soft,
                              borderColor: active ? yellow : "transparent",
                              borderWidth: 1,
                            }}
                          >
                            <Label
                              bold={active}
                              color={active ? c.gold : c.body}
                            >
                              {title}
                            </Label>
                          </Tap>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </ScrollView>
              <View
                className="flex-row"
                style={{
                  gap: 12,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderColor: c.line,
                }}
              >
                <Tap
                  onPress={() =>
                    edit({
                      ...draft,
                      service: undefined,
                      area: undefined,
                      sort: undefined,
                      budget: undefined,
                    })
                  }
                  style={{
                    backgroundColor: c.soft,
                    borderRadius: 24,
                    flex: 1,
                    alignItems: "center",
                    paddingVertical: 13,
                  }}
                >
                  <Label bold>重置</Label>
                </Tap>
                <Tap
                  onPress={() => {
                    apply({ ...draft, q: input.trim() || undefined });
                    close();
                  }}
                  style={{
                    backgroundColor: yellow,
                    borderRadius: 24,
                    flex: 2,
                    alignItems: "center",
                    paddingVertical: 13,
                  }}
                >
                  <Label bold color={onYellow}>
                    查看结果
                  </Label>
                </Tap>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
