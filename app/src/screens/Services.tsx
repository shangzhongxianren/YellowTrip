import React, { useState } from "react";
import {
  View,
  Pressable,
  TextInput,
  FlatList,
  ScrollView,
  Keyboard,
} from "react-native";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  ChevronDown,
  MapPin,
  Search,
  X,
  Footprints,
  Flower2,
  HandHeart,
  ThumbsUp,
  Sparkles,
  Leaf,
  Sun,
  Clock3,
  Heart,
  Coffee,
  Scissors,
  Hotel,
  Utensils,
} from "lucide-react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { horizontalPager } from "./Home/helpers/pager";
import {
  serviceIcon,
  type ServiceLabel,
  type ServiceFilter,
  type Venue,
} from "@yellow-trip/contract/schemas";
import { api, regionLocale } from "../api/client";
import { Tap, Label, Spinner } from "../components";
import { usePrimeCover } from "../components/CoverPanel";
import { NetworkImage } from "../components/NetworkImage";
import { useUI } from "../hooks/useUI";
import { useOpenProduct } from "../queries/store";
import { useTripNav } from "../navigation";
import { RegionPicker } from "./Home/components/RegionPicker";
import { useBodyPaint } from "../monitoring/Page";

const orange = "#F55B29";
const price = (p: Venue["products"][number]) =>
  new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: p.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(p.priceMinor / 100);
function StoreCard({ shop }: { shop: Venue }) {
  const prime = usePrimeCover();
  const nav = useTripNav(),
    open = useOpenProduct(),
    { c, dark } = useUI();
  const tint = dark ? "#422D26" : "#FFF1E7",
    accent = dark ? "#FFAB82" : "#C94915";
  return (
    <View
      style={{
        padding: 11,
        borderRadius: 15,
        backgroundColor: c.card,
        marginBottom: 10,
      }}
    >
      <Tap
        onPress={() =>
          nav.push("Shop", {
            shopId: shop.id,
            cover: shop.cover,
            coverTone: shop.coverTone,
          })
        }
        className="flex-row gap-3"
      >
        {shop.cover ? (
          <NetworkImage
            uri={shop.cover}
            onDisplay={() => {
              if (!shop.coverTone) prime(shop.cover);
            }}
            style={{ width: 76, height: 76, borderRadius: 11 }}
          />
        ) : (
          <View
            className="items-center justify-center"
            style={{
              height: 76,
              width: 76,
              borderRadius: 11,
              backgroundColor: tint,
            }}
          >
            <Flower2 size={34} color={accent} />
          </View>
        )}
        <View className="flex-1 gap-1">
          <View className="flex-row items-center">
            <Label bold size={18} lines={1} style={{ flex: 1 }}>
              {shop.name}
            </Label>
            <ChevronRight size={16} color={c.sub} />
          </View>
          <View className="flex-row items-center gap-2">
            <Label color={accent} size={13} bold>
              {shop.rating !== null
                ? shop.rating.toFixed(1) + " 分"
                : "暂无评分"}
            </Label>
            <Label size={12} muted lines={1} style={{ flex: 1 }}>
              {shop.reviews ? shop.reviews + " 条评价" : shop.hours}
            </Label>
          </View>
          <View className="flex-row items-center gap-1">
            <MapPin color={c.sub} size={13} />
            <Label lines={1} size={13} muted style={{ flex: 1 }}>
              {shop.address || shop.area}
            </Label>
          </View>
        </View>
      </Tap>
      {!!shop.intro && (
        <Label muted size={13} lines={1} style={{ marginTop: 8 }}>
          {shop.intro}
        </Label>
      )}
      {!!shop.products.length && (
        <View
          style={{
            marginTop: 9,
            borderTopWidth: 1,
            borderColor: c.line,
            paddingTop: 5,
          }}
        >
          {shop.products.slice(0, 2).map((p) => (
            <Tap
              key={p.id}
              onPress={() => open(shop.id, p.id)}
              className="flex-row items-center gap-2"
              style={{ minHeight: 37 }}
            >
              <View
                style={{
                  backgroundColor: tint,
                  paddingHorizontal: 5,
                  borderRadius: 5,
                  paddingVertical: 2,
                }}
              >
                <Label size={11} color={accent}>
                  {p.category.slice(0, 5)}
                </Label>
              </View>
              <Label bold color={orange} size={16}>
                {price(p)}
              </Label>
              <Label lines={1} style={{ flex: 1 }} size={13}>
                {p.name}
              </Label>
              <ChevronRight size={14} color={c.sub} />
            </Tap>
          ))}
        </View>
      )}
    </View>
  );
}
const sorts = {
  rating: "综合排序",
  price: "低价优先",
  new: "新店优先",
} as const;
const budgets = { "100": "¥100 内", "200": "¥200 内" };
const icons = {
  foot: Footprints,
  hands: HandHeart,
  flower: Flower2,
  leaf: Leaf,
  sun: Sun,
  sparkles: Sparkles,
  heart: Heart,
  coffee: Coffee,
  scissors: Scissors,
  hotel: Hotel,
  food: Utensils,
};
type ServiceRow = "categories" | "filters" | Venue;
const colors = [
  ["#FF8641", "#FFE7CF"],
  ["#DC7354", "#FFE4D9"],
  ["#DF8650", "#FFECD8"],
  ["#D86577", "#FFE2EA"],
  ["#689B7E", "#DFF3E6"],
  ["#D38A32", "#FFF0C7"],
] as const;

function CategoryRail({
  categories,
  selected,
  onSelect,
  swipe,
}: {
  categories: ServiceLabel[];
  selected?: string;
  onSelect: (value?: string) => void;
  swipe: ReturnType<typeof horizontalPager>;
}) {
  const { c, dark, size } = useUI();
  const gesture = React.useMemo(
    () => Gesture.Native().blocksExternalGesture(swipe),
    [swipe],
  );
  return (
    <View
      style={{
        backgroundColor: c.page,
        borderBottomWidth: 0.5,
        borderColor: c.line,
      }}
    >
      <GestureDetector gesture={gesture}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: 11,
            paddingBottom: 10,
            paddingHorizontal: 6,
            gap: 2,
          }}
        >
          {[undefined, ...categories].map((item, index) => {
            const value = item?.source,
              title = item?.title ?? "推荐",
              Glyph = item ? icons[item.icon] : ThumbsUp,
              active = value === selected;
            const [ink, tint] = colors[index % colors.length];
            return (
              <Pressable
                key={value ?? ""}
                accessibilityRole="button"
                accessibilityLabel={title}
                accessibilityState={{ selected: active }}
                onPress={() => onSelect(value)}
                style={{ alignItems: "center", minWidth: size(62), gap: 5 }}
              >
                <View
                  className="items-center justify-center"
                  style={{
                    height: size(41),
                    width: size(41),
                    borderRadius: 15,
                    borderWidth: 1,
                    borderColor: active ? "#FF8D53" : dark ? c.line : "#FFFFFF",
                    backgroundColor: active
                      ? dark
                        ? "#512D21"
                        : "#FFEBDD"
                      : c.card,
                  }}
                >
                  <Glyph
                    size={size(24)}
                    strokeWidth={1.7}
                    color={active ? orange : ink}
                    fill={active ? "#FFCA9E" : tint}
                  />
                </View>
                <Label
                  bold={active}
                  size={12}
                  color={active ? (dark ? "#FFAA80" : "#D94C19") : c.ink}
                  style={{ paddingHorizontal: 3 }}
                >
                  {title}
                </Label>
                <View
                  style={{
                    width: 14,
                    height: 2,
                    borderRadius: 2,
                    marginTop: -3,
                    backgroundColor: active ? orange : "transparent",
                  }}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </GestureDetector>
    </View>
  );
}
export function ServiceList({
  inline,
  category,
  regionId,
  active,
  swipe,
  ref,
}: {
  inline?: {
    menu: React.ReactNode;
    searchHeight: number;
    query: string;
    clear: () => void;
  };
  category: string;
  regionId?: string;
  active: boolean;
  swipe: ReturnType<typeof horizontalPager>;
  ref?: React.Ref<Pick<FlatList<ServiceRow>, "scrollToOffset">>;
}) {
  const { c, dark } = useUI(),
    open = useOpenProduct();
  const [local, set] = useState<ServiceFilter>({ category, regionId });
  const filter = inline ? { ...local, q: inline.query || undefined } : local;
  const list = React.useRef<FlatList<ServiceRow>>(null);
  React.useImperativeHandle(
    ref,
    () => ({
      scrollToOffset: (params) => list.current?.scrollToOffset(params),
    }),
    [],
  );
  const [height, setHeight] = useState(0),
    [menuHeight, setMenuHeight] = useState(0);
  const offset = React.useRef(0);
  const filterKey = JSON.stringify(filter);
  React.useLayoutEffect(() => {
    if (offset.current > menuHeight)
      list.current?.scrollToOffset({ offset: menuHeight, animated: false });
  }, [filterKey, menuHeight]);
  const [input, type] = useState(""),
    [choose, pick] = useState(false),
    [panel, toggle] = useState("");
  const regions = useQuery({
    queryKey: ["regions", regionLocale, undefined],
    enabled: active && !inline,
    queryFn: () => api.regions(),
    staleTime: 60000,
  });
  const region = regions.data?.items.find((x) => x.id === filter.regionId);
  const result = useInfiniteQuery({
    queryKey: ["services", filter],
    enabled: active,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api.services({ ...filter, cursor: pageParam }, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: 60000,
  });
  useBodyPaint("Home", result.dataUpdatedAt, active);
  // Keep the rail mounted across filter changes, even if a request fails.
  // Reuse the last page only within the same market until new rows arrive.
  const page = result.data?.pages[0];
  const [saved, save] = useState<{
    page: NonNullable<typeof page>;
    regionId?: string;
    showPromo: boolean;
  }>();
  const showPromo = !filter.q && !filter.service;
  React.useEffect(() => {
    if (page) save({ page, regionId: filter.regionId, showPromo });
  }, [page, filter.regionId, showPromo]);
  const previous = saved?.regionId === filter.regionId ? saved : undefined;
  const facets = page ?? previous?.page;
  const pending = result.isPending ? previous : undefined;
  const items =
    result.data?.pages.flatMap((p) => p.items) ?? pending?.page.items ?? [];
  const categories =
    facets?.serviceTabs ??
    (facets?.categories ?? []).map((source) => ({
      source,
      title: source,
      icon: serviceIcon(source),
    }));
  React.useEffect(() => {
    if (
      page?.serviceTabs &&
      local.service &&
      !page.serviceTabs.some((row) => row.source === local.service)
    )
      set((prev) => ({ ...prev, service: undefined }));
  }, [page, local.service]);
  const apply = (patch: Partial<ServiceFilter>) => {
    set({ ...local, ...patch });
    toggle("");
    Keyboard.dismiss();
  };
  const search = () => apply({ q: input.trim() || undefined });
  const filters = [
    [
      "area",
      facets?.areas.find((a) => a.id === filter.area)?.name ?? "全部区域",
    ],
    ["sort", sorts[filter.sort ?? "rating"]],
    ["budget", filter.budget ? budgets[filter.budget] : "价格筛选"],
  ];
  const options: [string, string][] =
    panel === "area"
      ? [
          ["", "全部区域"],
          ...(facets?.areas ?? []).map(
            (a) => [a.id, a.name] as [string, string],
          ),
        ]
      : panel === "sort"
        ? Object.entries(sorts)
        : [["", "不限价格"], ...Object.entries(budgets)];
  const promo = items.filter((s) => s.products.length).slice(0, 2);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {inline ? (
        <View
          style={{ height: inline.searchHeight, backgroundColor: c.card }}
        />
      ) : (
        <View
          className="flex-row items-center gap-2"
          style={{
            marginHorizontal: 12,
            marginTop: 8,
            marginBottom: 8,
            paddingLeft: 13,
            paddingRight: 4,
            borderRadius: 30,
            minHeight: 44,
            backgroundColor: c.card,
          }}
        >
          <Tap
            accessibilityLabel="选择服务城市"
            className="flex-row items-center gap-1"
            onPress={() => {
              Keyboard.dismiss();
              pick(true);
            }}
            style={{
              maxWidth: "30%",
              paddingVertical: 9,
              borderRightWidth: 1,
              borderColor: c.line,
              paddingRight: 6,
            }}
          >
            <Label lines={1} size={14} style={{ flexShrink: 1 }}>
              {region?.city ?? region?.name ?? "全球"}
            </Label>
            <ChevronDown color={c.sub} size={13} />
          </Tap>
          <Search color={c.sub} size={15} />
          <TextInput
            value={input}
            onChangeText={type}
            placeholder="搜商家或项目"
            placeholderTextColor={c.sub}
            maxLength={80}
            style={{ flex: 1, color: c.ink, fontSize: 15, padding: 0 }}
            returnKeyType="search"
            onSubmitEditing={search}
          />
          {!!(input || filter.q) && (
            <Tap
              accessibilityLabel="清除搜索"
              onPress={() => {
                type("");
                apply({ q: undefined });
              }}
            >
              <X color={c.sub} size={18} />
            </Tap>
          )}
          <Tap
            onPress={search}
            style={{
              backgroundColor: orange,
              borderRadius: 24,
              paddingHorizontal: 16,
              paddingVertical: 7,
            }}
          >
            <Label bold color="white">
              搜索
            </Label>
          </Tap>
        </View>
      )}
      <FlatList<ServiceRow>
        ref={list}
        data={["categories", "filters", ...items]}
        keyExtractor={(item) =>
          typeof item === "string" ? item : "shop-" + item.id
        }
        stickyHeaderIndices={inline ? [1] : [0]}
        removeClippedSubviews={false}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          minHeight: height + menuHeight,
          paddingBottom: 18,
        }}
        onEndReached={() => {
          if (result.hasNextPage && !result.isFetching && !result.isError)
            void result.fetchNextPage();
        }}
        ListHeaderComponent={
          inline ? (
            <View
              onLayout={(event) =>
                setMenuHeight(event.nativeEvent.layout.height)
              }
            >
              {inline.menu}
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          if (item === "categories")
            return (
              <CategoryRail
                categories={categories}
                selected={filter.service}
                swipe={swipe}
                onSelect={(service) => apply({ service })}
              />
            );
          if (item !== "filters")
            return (
              <View
                pointerEvents={pending ? "none" : "auto"}
                accessibilityElementsHidden={!!pending}
                importantForAccessibility={
                  pending ? "no-hide-descendants" : "auto"
                }
                style={{ paddingHorizontal: 9, opacity: pending ? 0.65 : 1 }}
              >
                <StoreCard shop={item} />
              </View>
            );
          return (
            <View style={{ paddingHorizontal: 9 }}>
              {promo.length === 2 && (pending?.showPromo ?? showPromo) && (
                <View className="flex-row gap-2" style={{ marginVertical: 6 }}>
                  {promo.map((s, i) => {
                    const p = s.products[0];
                    return (
                      <Tap
                        key={s.id}
                        disabled={!!pending}
                        onPress={() => open(s.id, p.id)}
                        style={{
                          flex: 1,
                          backgroundColor: dark
                            ? c.card
                            : i
                              ? "#FFF4EA"
                              : "#FFF7E3",
                          padding: 10,
                          borderRadius: 14,
                          borderWidth: 1,
                          borderColor: c.card,
                        }}
                      >
                        <View className="flex-row items-center justify-between">
                          <Label
                            bold
                            size={16}
                            color={dark ? c.ink : i ? "#853D24" : "#593D17"}
                          >
                            {i ? "到店体验" : "精选项目"}
                          </Label>
                          <ChevronRight size={16} color={c.sub} />
                        </View>
                        <View
                          className="flex-row gap-2 items-center"
                          style={{ marginTop: 8 }}
                        >
                          {s.cover ? (
                            <NetworkImage
                              uri={s.cover}
                              style={{
                                height: 42,
                                width: 42,
                                borderRadius: 10,
                              }}
                            />
                          ) : (
                            <Clock3 color={orange} />
                          )}
                          <View className="flex-1">
                            <Label size={13} bold lines={1}>
                              {p.category}
                            </Label>
                            <Label size={13} color={orange} bold>
                              {price(p)}
                            </Label>
                          </View>
                        </View>
                      </Tap>
                    );
                  })}
                </View>
              )}
              <View className="flex-row gap-2" style={{ marginVertical: 8 }}>
                {filters.map(([id, title]) => (
                  <Tap
                    key={id}
                    className="flex-row items-center justify-center gap-1"
                    style={{
                      flex: 1,
                      backgroundColor: c.card,
                      borderRadius: 10,
                      minHeight: 39,
                    }}
                    onPress={() => toggle(panel === id ? "" : id)}
                  >
                    <Label
                      size={13}
                      lines={1}
                      style={{ flexShrink: 1 }}
                      color={
                        panel === id || filter[id as keyof ServiceFilter]
                          ? orange
                          : c.ink
                      }
                    >
                      {title}
                    </Label>
                    <ChevronDown size={14} color={c.sub} />
                  </Tap>
                ))}
              </View>
              {!!panel && (
                <View
                  className="flex-row flex-wrap gap-2"
                  style={{ marginBottom: 10 }}
                >
                  {options.map(([value, title]) => (
                    <Tap
                      key={value}
                      onPress={() => apply({ [panel]: value || undefined })}
                      style={{
                        backgroundColor: c.card,
                        padding: 10,
                        borderRadius: 9,
                      }}
                    >
                      <Label size={14}>{title}</Label>
                    </Tap>
                  ))}
                </View>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          result.isError ? (
            <Tap
              style={{ alignItems: "center", padding: 18 }}
              onPress={() =>
                void (result.isFetchNextPageError
                  ? result.fetchNextPage()
                  : result.refetch())
              }
            >
              <Label color={orange}>加载失败，点击重试</Label>
            </Tap>
          ) : result.isPending || result.isFetchingNextPage ? (
            <Spinner />
          ) : items.length ? null : (
            <Tap
              style={{ padding: 30, alignItems: "center", gap: 10 }}
              onPress={() => {
                inline?.clear();
                set({ category: filter.category, regionId: filter.regionId });
                type("");
                toggle("");
              }}
            >
              <Label muted>暂无符合条件的商家</Label>
              <Label color={orange}>清空筛选</Label>
            </Tap>
          )
        }
      />
      {choose && regions.data && (
        <RegionPicker
          regions={regions.data}
          close={() => pick(false)}
          choose={(regionId) => {
            apply({ regionId, area: undefined, service: undefined });
            pick(false);
          }}
        />
      )}
    </View>
  );
}
