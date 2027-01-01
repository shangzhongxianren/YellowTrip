import { CategorySkeleton } from "../components/Skeleton";
import { Choice, DiscoverySearch, gutter } from "../components/Discovery";
import React, { useState } from "react";
import {
  View,
  Modal,
  Pressable,
  ScrollView,
  Keyboard,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { horizontalPager } from "./Home/helpers/pager";
import {
  ChevronRight,
  Clock3,
  MapPin,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import type {
  Venue,
  ServiceFilter,
  ServiceLabel,
} from "@yellow-trip/contract/schemas";
import { Label, Tap, yellow } from "../components";
import { usePrimeCover } from "../components/CoverPanel";
import { useUI, onYellow } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { LargeCard } from "./LargeCard";

import scene1 from "../../assets/spa/1.jpg";
import scene2 from "../../assets/spa/2.jpg";
import scene3 from "../../assets/spa/3.jpg";
import scene4 from "../../assets/spa/4.jpg";
import scene5 from "../../assets/spa/5.jpg";

export const massageCategory = "按摩足疗";

// Only the original demo logos need landscape artwork. Respect merchant replacements.
const scenes = new Map<string, number>([
  ["https://yellow-trip-admin-dev.pages.dev/spa-1.jpg", scene1],
  ["https://yellow-trip-admin-dev.pages.dev/spa-2.jpg", scene2],
  ["https://yellow-trip-admin-dev.pages.dev/spa-3.jpg", scene3],
  ["https://yellow-trip-admin-dev.pages.dev/spa-4.jpg", scene4],
  ["https://yellow-trip-admin-dev.pages.dev/spa-5.jpg", scene5],
]);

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
    <LargeCard
      id={shop.id}
      title={shop.name}
      tag={tag}
      cover={shop.cover || first?.cover || ""}
      scene={scene}
      rating={shop.rating}
      address={shop.address || shop.area}
      onDisplay={() => {
        if (shop.cover && !shop.coverTone) prime(shop.cover);
      }}
      onPress={() =>
        nav.push("Shop", {
          shopId: shop.id,
          cover: shop.cover,
          coverTone: shop.coverTone,
        })
      }
      details={
        <View className="flex-row items-center flex-wrap" style={{ gap: 6 }}>
          <View
            className="flex-row items-center"
            style={{ gap: 4, flexGrow: 1, flexShrink: 1, maxWidth: "100%" }}
          >
            <MapPin size={15} color={c.sub} />
            <Label muted size={13} lines={1} style={{ flexShrink: 1 }}>
              {shop.address || shop.area}
            </Label>
            <View
              style={{
                height: 12,
                width: 1,
                backgroundColor: c.line,
                marginHorizontal: 4,
              }}
            />
            <Clock3 size={14} color={c.sub} />
            <Label muted size={13} lines={1} style={{ flexShrink: 1 }}>
              {shop.hours || "营业时间未提供"}
            </Label>
          </View>
          {first && (
            <View
              className="flex-row items-baseline"
              style={{ marginLeft: "auto", gap: 2 }}
            >
              <Label size={13} bold>
                {first.currency === "CNY" ? "¥" : first.currency}
              </Label>
              <Label size={21} bold style={{ fontVariant: ["tabular-nums"] }}>
                {price / 100}
              </Label>
              <Label size={12} muted>
                起
              </Label>
            </View>
          )}
        </View>
      }
    />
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
export function MassageCategories({
  loading,
  swipe,
  filter,
  categories,
  apply,
}: Pick<Props, "filter" | "categories" | "apply"> & {
  loading: boolean;
  swipe: ReturnType<typeof horizontalPager>;
}) {
  const { c } = useUI();
  const gesture = React.useMemo(
    () => Gesture.Native().blocksExternalGesture(swipe),
    [swipe],
  );
  return (
    <View
      style={{
        backgroundColor: c.card,
        paddingHorizontal: gutter,
        paddingTop: 9,
        paddingBottom: 10,
      }}
    >
      {loading ? (
        <CategorySkeleton />
      ) : (
        <GestureDetector gesture={gesture}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 8 }}
          >
            {[{ source: "", title: "全部" }, ...categories].map((item) => {
              const active = (filter.service ?? "") === item.source;
              return (
                <Choice
                  key={item.source}
                  title={item.title}
                  active={active}
                  select={() => apply({ service: item.source || undefined })}
                />
              );
            })}
          </ScrollView>
        </GestureDetector>
      )}
    </View>
  );
}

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
  const { c } = useUI();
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
    (g) =>
      g.key !== "service" &&
      filter[g.key] &&
      !(g.key === "sort" && filter.sort === "rating"),
  );
  const search = () => apply({ q: input.trim() || undefined });
  return (
    <View
      style={{
        backgroundColor: c.card,
        paddingHorizontal: gutter,
        paddingTop: 12,
        gap: 9,
      }}
    >
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <DiscoverySearch
          accessibilityLabel="搜索按摩商家或项目"
          value={input}
          onChangeText={type}
          submit={search}
          placeholder="搜索商家或项目"
          clear={
            input || filter.q
              ? () => {
                  type("");
                  apply({ q: undefined });
                }
              : undefined
          }
        />
        <Tap
          accessibilityLabel="筛选分类"
          onPress={() => {
            Keyboard.dismiss();
            edit(filter);
          }}
          style={{
            borderWidth: 1,
            borderColor: selected.length ? c.ink : c.line,
            backgroundColor: selected.length ? c.ink : c.card,
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 14,
            minHeight: 46,
            borderRadius: 13,
          }}
        >
          <SlidersHorizontal
            color={selected.length ? c.card : c.ink}
            size={17}
          />
          <Label size={13} color={selected.length ? c.card : c.ink} bold>
            筛选
          </Label>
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
