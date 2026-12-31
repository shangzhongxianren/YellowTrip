import React, { useEffect, useMemo, useState } from "react";
import {
  Animated,
  BackHandler,
  Keyboard,
  Linking,
  PanResponder,
  ScrollView,
  TextInput,
  View,
  Alert,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronUp,
  Crosshair,
  Search,
  X,
  Navigation2,
} from "lucide-react-native";
import type { MapItem } from "@yellow-trip/contract/schemas";
import { api } from "../../api/client";
import { useAuthStore } from "../../auth/store";
import {
  Label,
  Tap,
  Button,
  Photo,
  Icon,
  Spinner,
  yellow,
} from "../../components";
import { useUI } from "../../hooks/useUI";
import { usePosition, locate } from "../../location";
import { useTripNav } from "../../navigation";
import { Canvas } from "./Canvas";

function distance(m: number | null) {
  return m === null ? "" : m < 1000 ? m + " m" : (m / 1000).toFixed(1) + " km";
}
function Summary({ item }: { item: MapItem }) {
  const { c } = useUI();
  return (
    <View style={{ flex: 1, gap: 3 }}>
      <Label lines={1} bold size={17}>
        {item.name}
      </Label>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Label bold color={c.gold}>
          {item.rating === null ? "暂无评分" : "★ " + item.rating.toFixed(1)}
        </Label>
        <Label size={12} muted lines={1} style={{ flex: 1 }}>
          {item.reviews ? item.reviews + " 条评价 · " : ""}
          {item.category}
        </Label>
        <Label size={12} muted>
          {distance(item.distanceM)}
        </Label>
      </View>
      <Label muted size={12} lines={1}>
        {item.address || "地址待补充"}
      </Label>
    </View>
  );
}
function Directions({ item }: { item: MapItem }) {
  return (
    <Tap
      onPress={() =>
        void Linking.openURL(
          "https://www.google.com/maps/dir/?api=1&destination=" +
            item.lat +
            "," +
            item.lng,
        ).catch(() => Alert.alert("暂时无法打开 Google 地图"))
      }
      style={{
        flexDirection: "row",
        gap: 5,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: yellow,
        paddingHorizontal: 20,
        height: 42,
        borderRadius: 22,
      }}
    >
      <Navigation2 color="#251f10" size={17} />
      <Label color="#251f10" bold>
        到这去
      </Label>
    </Tap>
  );
}
export function NearbyMap({
  regionId,
  city,
  initialCategory,
}: {
  initialCategory?: string;
  regionId: string;
  city?: string;
}) {
  const { c, height, fontScale } = useUI(),
    nav = useTripNav(),
    focused = useIsFocused();
  const { point, status, canAsk } = usePosition(),
    uid = useAuthStore((s) => s.session?.userId);
  const [query, search] = useState(""),
    [category, filter] = useState(initialCategory ?? ""),
    [selected, select] = useState(""),
    [reset, recenter] = useState(0);
  const [large, enlarge] = useState(false),
    [browseCity, browse] = useState(false);
  const center = browseCity ? undefined : point;
  const shops = useQuery({
    queryKey: ["map-shops", regionId, center?.lat, center?.lng, uid],
    queryFn: () => api.mapShops(regionId, center),
    enabled: !!regionId && focused,
    staleTime: 30000,
    gcTime: 0,
    retry: 1,
  });
  const all = shops.data?.items;
  const items = useMemo(
    () =>
      (all ?? []).filter(
        (s) =>
          (!category || s.category === category) &&
          [s.name, s.address, s.category]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [all, category, query],
  );
  const item = items.find((s) => s.id === selected);
  const categories = [
    ...new Set([
      ...(initialCategory ? [initialCategory] : []),
      ...(all?.map((s) => s.category) ?? []),
    ]),
  ];
  const choose = (id: string) => {
    Keyboard.dismiss();
    select(id);
    enlarge(false);
  };
  const clear = () => {
    choose("");
    filter("");
    search("");
  };
  const expand = () =>
    item
      ? nav.push("Shop", {
          shopId: item.id,
          fromMap: true,
          cover: item.images[0],
          coverTone: item.coverTone,
        })
      : enlarge(true);
  const close = () => choose("");
  useEffect(() => {
    select("");
    filter(initialCategory ?? "");
    enlarge(false);
  }, [regionId, center?.lat, center?.lng, initialCategory]);
  useEffect(() => {
    if (!focused || (!selected && !large)) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      select("");
      enlarge(false);
      return true;
    });
    return () => sub.remove();
  }, [focused, selected, large]);
  const drag = React.useRef(new Animated.Value(0)).current;
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dy) > 7 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) =>
      drag.setValue(Math.max(-60, Math.min(60, g.dy / 2))),
    onPanResponderRelease: (_, g) => {
      drag.setValue(0);
      if (g.dy < -32 || g.vy < -0.6) expand();
      else if (g.dy > 32 || g.vy > 0.6) close();
    },
    onPanResponderTerminate: () => drag.setValue(0),
  });
  const locateAgain = () => {
    if (!canAsk && !point) {
      void Linking.openSettings();
      return;
    }
    clear();
    browse(false);
    recenter((n) => n + 1);
    void locate(true);
  };
  const scope = center ? "附近 20 km" : city || "当前城市";
  const hint =
    status === "loading"
      ? "正在定位…"
      : status === "disabled"
        ? "定位服务已关闭"
        : status === "failed"
          ? "定位失败"
          : !canAsk
            ? "前往设置开启定位"
            : "开启定位";
  return (
    <View style={{ flex: 1, backgroundColor: c.page, overflow: "hidden" }}>
      <View style={{ paddingHorizontal: 12, paddingVertical: 9, gap: 9 }}>
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 24,
            boxShadow: c.shadow,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 14,
            gap: 9,
          }}
        >
          <Search size={18} color={c.sub} />
          <TextInput
            placeholder="搜索商家、地址或分类"
            accessibilityLabel="搜索地图商家"
            placeholderTextColor={c.sub}
            value={query}
            onChangeText={(s) => {
              select("");
              search(s);
            }}
            maxLength={80}
            style={{ flex: 1, height: 44, color: c.ink, fontSize: 15 }}
            returnKeyType="search"
          />
          {query ? (
            <Tap onPress={clear} accessibilityLabel="清空搜索">
              <X size={19} color={c.sub} />
            </Tap>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8 }}
        >
          {["", ...categories].map((cat) => (
            <Tap
              key={cat}
              accessibilityState={{ selected: category === cat }}
              onPress={() => {
                choose("");
                filter(cat);
              }}
              style={{
                paddingHorizontal: 15,
                paddingVertical: 7,
                backgroundColor: category === cat ? yellow : c.card,
                borderRadius: 20,
                boxShadow: c.shadow,
              }}
            >
              <Label
                bold={category === cat}
                color={category === cat ? "#211c0e" : c.ink}
              >
                {cat || "推荐"}
              </Label>
            </Tap>
          ))}
        </ScrollView>
      </View>
      <View style={{ flex: 1 }}>
        <Canvas
          browserKey={shops.data?.browserKey}
          items={items}
          point={center}
          selected={item?.id}
          reset={reset}
          onSelect={(id) => {
            if (!id || items.some((s) => s.id === id)) choose(id);
          }}
        />
        <Tap
          accessibilityLabel="重新定位"
          onPress={locateAgain}
          style={{
            position: "absolute",
            right: 12,
            bottom: 36,
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 22,
            backgroundColor: c.card,
            elevation: 3,
          }}
        >
          <Crosshair color={c.ink} size={22} />
        </Tap>
      </View>
      <Animated.View
        style={{
          backgroundColor: c.card,
          borderTopLeftRadius: 28,
          boxShadow: c.lift,
          borderTopRightRadius: 28,
          maxHeight: "68%",
          transform: [{ translateY: drag }],
        }}
      >
        <View {...pan.panHandlers}>
          <Tap
            accessibilityLabel={
              item ? "展开商家详情" : large ? "收起商家列表" : "展开商家列表"
            }
            onPress={large ? close : expand}
            style={{ alignItems: "center", paddingVertical: 10 }}
          >
            <View
              style={{
                height: 4,
                width: 40,
                borderRadius: 2,
                backgroundColor: c.sub,
                opacity: 0.38,
              }}
            />
          </Tap>
          {item ? (
            <View>
              {item.images.length > 0 && (
                <Tap
                  accessibilityLabel="查看商家详情"
                  onPress={expand}
                  style={{
                    height: Math.min(90, height * 0.1),
                    flexDirection: "row",
                    gap: 3,
                  }}
                >
                  {item.images.map((uri) => (
                    <View
                      key={uri}
                      style={{
                        flex: 1,
                        overflow: "hidden",
                        backgroundColor: c.soft,
                      }}
                    >
                      <Photo uri={uri} />
                    </View>
                  ))}
                </Tap>
              )}
              <View style={{ flexDirection: "row", padding: 14, gap: 8 }}>
                <Tap style={{ flex: 1 }} onPress={expand}>
                  <Summary item={item} />
                </Tap>
                <Tap
                  onPress={close}
                  accessibilityLabel="关闭商家卡片"
                  hitSlop={8}
                >
                  <X size={21} color={c.sub} />
                </Tap>
              </View>
            </View>
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 15,
                paddingBottom: 8,
              }}
            >
              <Label bold lines={1} style={{ flex: 1 }}>
                {scope} · {items.length} 家
              </Label>
              {!center && (
                <Tap onPress={locateAgain} disabled={status === "loading"}>
                  <Label color={c.gold} bold size={13}>
                    {point ? "回到附近" : hint}
                  </Label>
                </Tap>
              )}
            </View>
          )}
        </View>
        {item ? (
          <View
            style={{
              flexDirection: "row",
              paddingHorizontal: 14,
              paddingBottom: 12,
              gap: 8,
              alignItems: "center",
            }}
          >
            <Tap onPress={expand} style={{ flex: 1 }}>
              <Label muted size={12} lines={1}>
                {item.hours}
              </Label>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Label bold>商家详情</Label>
                <ChevronUp color={c.ink} size={18} />
              </View>
            </Tap>
            <Directions item={item} />
          </View>
        ) : (
          <ScrollView
            key={category + ":" + query}
            keyboardShouldPersistTaps="handled"
            style={{
              height: large
                ? height * 0.48
                : Math.min(height * 0.23, 180 * fontScale),
            }}
            contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 10 }}
          >
            {shops.isPending ? (
              <Spinner />
            ) : shops.isError ? (
              <Button
                label="加载失败，点此重试"
                onPress={() => void shops.refetch()}
              />
            ) : !items.length ? (
              <View
                style={{ alignItems: "center", paddingVertical: 15, gap: 9 }}
              >
                <Label muted>
                  {initialCategory && category === initialCategory && !query
                    ? "该范围内暂无已标注位置的按摩商家"
                    : all?.length
                      ? "没有符合条件的商家"
                      : "该范围内暂无已标注商家"}
                </Label>
                {all?.length ? (
                  <Button label="清空筛选" onPress={clear} />
                ) : center ? (
                  <Button
                    label={"浏览" + (city || "当前城市")}
                    onPress={() => {
                      clear();
                      browse(true);
                    }}
                  />
                ) : null}
              </View>
            ) : (
              items.map((s) => (
                <Tap
                  key={s.id}
                  onPress={() => choose(s.id)}
                  accessibilityLabel={"选择" + s.name}
                  style={{
                    flexDirection: "row",
                    gap: 12,
                    alignItems: "center",
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderColor: c.line,
                  }}
                >
                  <View
                    style={{
                      width: 70,
                      height: 70,
                      borderRadius: 16,
                      overflow: "hidden",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: c.soft,
                    }}
                  >
                    {s.images[0] ? (
                      <Photo uri={s.images[0]} />
                    ) : (
                      <Icon name="pin" />
                    )}
                  </View>
                  <Summary item={s} />
                </Tap>
              ))
            )}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}
