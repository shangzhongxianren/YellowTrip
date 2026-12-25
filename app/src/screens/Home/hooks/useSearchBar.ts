import { useCallback, useRef, useState } from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";

const HIDE_DISTANCE = 48,
  SHOW_DISTANCE = 28;
export function useSearchBar() {
  const [hidden, setHidden] = useState(false);
  const state = useRef({ hidden: false, anchor: 0, focused: false });
  const height = useSharedValue(0),
    progress = useSharedValue(0);
  const change = useCallback(
    (hide: boolean, y: number) => {
      const s = state.current;
      s.anchor = y;
      if (s.hidden === hide) return;
      s.hidden = hide;
      setHidden(hide);
      progress.value = withTiming(hide ? 1 : 0, {
        duration: 190,
        easing: Easing.out(Easing.quad),
      });
    },
    [progress],
  );
  const reset = useCallback(() => change(false, 0), [change]);
  const onScroll = useCallback(
    ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const s = state.current;
      const max = Math.max(
        0,
        e.contentSize.height - e.layoutMeasurement.height,
      );
      const y = Math.min(max, Math.max(0, e.contentOffset.y));
      if (y <= 1 || s.focused) return change(false, y);
      // Accumulate travel from the last reversal, ignoring overscroll and bottom layout changes.
      if (s.hidden) {
        s.anchor = Math.min(max, Math.max(s.anchor, y));
        if (s.anchor - y >= SHOW_DISTANCE) change(false, y);
      } else {
        s.anchor = Math.min(s.anchor, y);
        if (y - s.anchor >= HIDE_DISTANCE && max > height.value + 1)
          change(true, y);
      }
    },
    [change, height],
  );
  const style = useAnimatedStyle(() => ({
    marginTop: -height.value * progress.value,
  }));
  return {
    hidden,
    style,
    onScroll,
    reset,
    measure: (e: LayoutChangeEvent) => {
      height.value = e.nativeEvent.layout.height;
    },
    focus: () => {
      state.current.focused = true;
    },
    blur: () => {
      state.current.focused = false;
    },
  };
}
