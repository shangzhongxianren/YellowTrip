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
import { Icon, Label, Tap, yellow, type IconName } from "../../../components";
import { artwork } from "../../../artwork";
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
  const fallback = (
    <Icon
      color={color}
      name={
        "icons/" + item.iconKey in artwork ? (item.iconKey as IconName) : "pin"
      }
      size={size}
    />
  );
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
  const swatches = [
    [c.honey, c.gold],
    [c.sage, c.leaf],
    [c.blush, c.rose],
    [c.sage, c.leaf],
    [c.honey, c.gold],
  ] as const;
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
  const h = size(58) + Math.ceil(size(14) * 1.5 * fontScale);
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
        paddingTop: 2,
        paddingBottom: 6,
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
                renderItem={({ item, index: tile }) => {
                  const [tint, ink] = swatches[tile % swatches.length]!;
                  const selected =
                    item.target.kind === "category" &&
                    item.target.targetId === active;
                  return (
                    <Tap
                      key={item.id}
                      accessibilityState={{ selected }}
                      onPress={() => onSelect(item)}
                      className="items-center justify-center"
                      style={{ height: h, gap: 6 }}
                    >
                      <View
                        style={{
                          backgroundColor: selected ? yellow : tint,
                          borderRadius: item.iconStyle === "round" ? 99 : 18,
                          overflow: "hidden",
                          padding:
                            item.iconStyle && item.iconStyle !== "plain"
                              ? 8
                              : 7,
                        }}
                      >
                        <TileIcon
                          item={item}
                          color={selected ? onYellow : ink}
                          size={size(
                            item.iconStyle && item.iconStyle !== "plain"
                              ? 30
                              : 32,
                          )}
                        />
                      </View>
                      <Label lines={1} size={13} bold={selected}>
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
