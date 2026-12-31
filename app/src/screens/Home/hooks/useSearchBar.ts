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

import { scrollIntent } from "../helpers/layout";
export function useSearchBar() {
  const [hidden, setHidden] = useState(false);
  const state = useRef({ hidden: false, anchor: 0, focused: false });
  const [height, setHeight] = useState(48);
  const progress = useSharedValue(0);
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
      const intent = scrollIntent(s, e.contentOffset.y, max, height);
      if (intent.hidden !== s.hidden) change(intent.hidden, intent.anchor);
      else s.anchor = intent.anchor;
    },
    [change, height],
  );
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -height * progress.value }],
  }));
  return {
    height,
    hidden,
    style,
    onScroll,
    reset,
    measure: (e: LayoutChangeEvent) => {
      const actual = e.nativeEvent.layout.height;
      if (actual > 0) setHeight(actual);
    },
    focus: () => {
      state.current.focused = true;
    },
    blur: () => {
      state.current.focused = false;
    },
  };
}
