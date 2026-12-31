import React from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import Animated, {
  type SharedValue,
  useSharedValue,
  useDerivedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from "react-native-reanimated";
import { useUI } from "../../../hooks/useUI";

export function useChannelMotion(
  position: SharedValue<number>,
  index: number,
  reduced: boolean,
) {
  const widths = useSharedValue<number[]>([]);
  const measured = React.useRef<number[]>([]);
  const offset = useSharedValue(0);
  const tapDelta = useSharedValue(0);
  const progress = useDerivedValue(() => position.value + tapDelta.value);
  const line = useAnimatedStyle(() => {
    const sizes = widths.value;
    const p = Math.max(0, progress.value),
      i = Math.floor(p);
    let x = 0;
    for (let n = 0; n < i; n++) x += sizes[n] ?? 80;
    const width = sizes[i] ?? 80;
    x += width / 2 + ((p - i) * (width + (sizes[i + 1] ?? 80))) / 2;
    return {
      opacity: sizes[i] ? 1 : 0,
      transform: [{ translateX: x - offset.value - 13 }],
    };
  });
  return {
    line,
    progress,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.value = e.nativeEvent.contentOffset.x;
    },
    measure: (i: number, w: number) => {
      if (measured.current[i] === w) return;
      measured.current[i] = w;
      widths.value = measured.current.slice();
    },
    select: (target: number) => {
      if (
        reduced ||
        target === index ||
        target < 0 ||
        position.value === target
      )
        return;
      tapDelta.value = progress.value - target;
      tapDelta.value = withTiming(0, { duration: 180 });
    },
  };
}
export function ChannelTitle({
  progress,
  index,
  title,
}: {
  progress: SharedValue<number>;
  index: number;
  title: string;
}) {
  const { c, size } = useUI();
  const style = useAnimatedStyle(() => {
    const active = Math.max(0, 1 - Math.abs(progress.value - index));
    return {
      color: interpolateColor(active, [0, 1], [c.sub, c.ink]),
      fontWeight: active > 0.5 ? "800" : "500",
      transform: [{ scale: (16 + 5 * active) / 21 }],
    };
  });
  return (
    <Animated.Text
      numberOfLines={1}
      style={[
        {
          fontSize: size(21),
          lineHeight: size(30),
          textAlign: "center",
        },
        style,
      ]}
    >
      {title}
    </Animated.Text>
  );
}
