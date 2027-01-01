import { LegendList } from "@legendapp/list/react-native";
import React, { useState } from "react";
import { View } from "react-native";
import { NetworkImage } from "../../../components/NetworkImage";
import { GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useReducedMotion,
} from "react-native-reanimated";
import { Label, Tap, yellow } from "../../../components";
import {
  BedDouble,
  Coffee,
  Flower2,
  Utensils,
  MountainSnow,
  MapPin,
  Plane,
  Waves,
  Bike,
  Moon,
  Images,
  Ticket,
  Compass,
} from "lucide-react-native";
import { horizontalPager } from "../helpers/pager";
import { useUI, onYellow } from "../../../hooks/useUI";
import type { api } from "../../../api/client";
type Items = Awaited<ReturnType<typeof api.config>>["shortcuts"];
function TileIcon({
  item,
  size,
  color,
}: {
  item: Items[number];
  size: number;
  color: string;
}) {
  const icons: Record<string, typeof MapPin> = {
    hotel: BedDouble,
    cafe: Coffee,
    massage: Flower2,
    food: Utensils,
    mountain: MountainSnow,
    coast: Waves,
    ride: Bike,
    night: Moon,
    gallery: Images,
    fun: Ticket,
    trips: Compass,
    plane: Plane,
  };
  const Glyph =
    item.label === "景点" ? MountainSnow : (icons[item.iconKey] ?? MapPin);
  const fallback = <Glyph color={color} size={size} strokeWidth={1.75} />;
  return item.iconUrl ? (
    <NetworkImage
      uri={item.iconUrl}
      contentFit="contain"
      style={{ width: size, height: size, borderRadius: 10 }}
      fallback={fallback}
    />
  ) : (
    fallback
  );
}
export function Menu({
  items,
  active,
  onSelect,
  parent,
}: {
  items: Items;
  active?: string;
  onSelect: (item: Items[number]) => void;
  parent: ReturnType<typeof horizontalPager>;
}) {
  const { c, width, size, fontScale } = useUI();
  const grouped = new Map<number, Items>();
  for (const item of items) {
    const page = item.page ?? 1;
    if (!grouped.has(page)) grouped.set(page, []);
    grouped.get(page)!.push(item);
  }
  const pages = [...grouped.values()];
  const last = pages.length - 1;
  const [current, setCurrent] = useState(() =>
    Math.max(
      0,
      pages.findIndex((page) =>
        page.some(
          (item) =>
            item.target.kind === "category" && item.target.targetId === active,
        ),
      ),
    ),
  );
  const position = useSharedValue(current);
  const reduce = useReducedMotion();
  const h = size(46) + Math.ceil(size(13) * 1.5 * fontScale);
  const heights = pages.map((list) => Math.ceil(list.length / 5) * h);
  const index = Math.min(current, Math.max(0, last));
  React.useEffect(() => {
    position.value = index;
  }, [position, index, last]);
  const animate = useAnimatedStyle(() => {
    const value = Math.max(0, Math.min(position.value, last));
    const low = Math.floor(value),
      high = Math.ceil(value);
    return {
      height:
        (heights[low] ?? 0) +
        ((heights[high] ?? 0) - (heights[low] ?? 0)) * (value - low),
      transform: [{ translateX: -value * width }],
    };
  });
  const duration = reduce ? 0 : 205;
  const pan = horizontalPager()
    .enabled(last > 0)
    .blocksExternalGesture(parent)
    .onUpdate((e) => {
      position.value = Math.max(
        0,
        Math.min(index - e.translationX / width, last),
      );
    })
    .onEnd((e, success) => {
      if (!success) {
        position.value = withTiming(index, { duration });
        return;
      }
      const dir =
        Math.abs(e.velocityX) > 450
          ? -Math.sign(e.velocityX)
          : Math.abs(e.translationX) > width * 0.22
            ? -Math.sign(e.translationX)
            : 0;
      const target = Math.max(0, Math.min(index + dir, last));
      position.value = withTiming(target, { duration }, (ok) => {
        if (ok) runOnJS(setCurrent)(target);
      });
    });
  if (!items.length) return null;
  return (
    <View
      testID="shortcuts"
      style={{
        backgroundColor: c.card,
        paddingTop: 10,
        paddingBottom: 5,
        overflow: "hidden",
      }}
    >
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View
          style={[
            {
              width: width * pages.length,
              flexDirection: "row",
              overflow: "hidden",
            },
            animate,
          ]}
        >
          {pages.map((list, i) => (
            <View
              key={list[0].page ?? 1}
              accessibilityElementsHidden={i !== index}
              importantForAccessibility={
                i !== index ? "no-hide-descendants" : "auto"
              }
              style={{
                width,
                height: heights[i],
              }}
            >
              <LegendList
                data={list}
                numColumns={5}
                scrollEnabled={false}
                estimatedItemSize={h}
                keyExtractor={(item) => item.id}
                extraData={`${active}:${c.card}`}
                renderItem={({ item }) => {
                  const selected =
                    item.target.kind === "category" &&
                    item.target.targetId === active;
                  return (
                    <Tap
                      key={item.id}
                      accessibilityState={{ selected }}
                      onPress={() => onSelect(item)}
                      className="items-center justify-center"
                      style={{ height: h }}
                    >
                      <View
                        style={{
                          width: size(38),
                          height: size(36),
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {!item.iconUrl && (
                          <View
                            style={{
                              position: "absolute",
                              width: selected ? size(34) : size(19),
                              height: selected ? size(34) : size(19),
                              right: selected ? size(2) : 0,
                              bottom: selected ? 1 : 3,
                              borderRadius: 20,
                              backgroundColor: selected ? yellow : c.iconSpot,
                            }}
                          />
                        )}
                        <View style={{ zIndex: 1 }}>
                          <TileIcon
                            item={item}
                            color={selected && !item.iconUrl ? onYellow : c.ink}
                            size={size(item.iconUrl ? 32 : 27)}
                          />
                        </View>
                      </View>
                      <Label
                        lines={1}
                        size={13}
                        bold={selected}
                        style={{ marginTop: 3 }}
                      >
                        {item.label}
                      </Label>
                    </Tap>
                  );
                }}
              />
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
      {last > 0 && (
        <View className="flex-row justify-center">
          {pages.map((p, i) => (
            <Tap
              key={p[0].page ?? 1}
              accessibilityLabel={"分类第" + (i + 1) + "页"}
              accessibilityState={{ selected: index === i }}
              onPress={() => {
                position.value = withTiming(i, { duration }, (ok) => {
                  if (ok) runOnJS(setCurrent)(i);
                });
              }}
              style={{ paddingVertical: 9, paddingHorizontal: 2 }}
            >
              <View
                style={{
                  height: 4,
                  borderRadius: 3,
                  width: index === i ? 16 : 8,
                  backgroundColor: index === i ? yellow : c.line,
                }}
              />
            </Tap>
          ))}
        </View>
      )}
    </View>
  );
}
