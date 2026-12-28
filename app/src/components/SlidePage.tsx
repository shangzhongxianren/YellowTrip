import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTripNav } from "../navigation";
import { useUI } from "../hooks/useUI";

// Keep the previous card mounted until the reverse transition finishes.
export function SlidePage({
  children,
  vertical = false,
}: {
  children: React.ReactNode;
  vertical?: boolean;
}) {
  const nav = useTripNav(),
    { width, height, c } = useUI(),
    reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  const leaving = React.useRef(false),
    allowed = React.useRef(false);
  React.useLayoutEffect(() => {
    if (reduced) {
      progress.value = 1;
      return;
    }
    progress.value = withTiming(1, {
      duration: 295,
      easing: Easing.out(Easing.cubic),
    });
    return nav.addListener("beforeRemove", (e) => {
      if (allowed.current) return;
      e.preventDefault();
      if (leaving.current) return;
      leaving.current = true;
      const finish = () => {
        allowed.current = true;
        nav.dispatch(e.data.action);
      };
      progress.value = withTiming(
        0,
        { duration: 225, easing: Easing.inOut(Easing.quad) },
        (done) => {
          if (done) runOnJS(finish)();
        },
      );
    });
  }, [nav, progress, reduced]);
  const page = useAnimatedStyle(() => ({
    transform: vertical
      ? [{ translateY: (1 - progress.value) * height }]
      : [{ translateX: (1 - progress.value) * width }],
  }));
  const shade = useAnimatedStyle(() => ({ opacity: 0.12 * progress.value }));
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: "#070707" }, shade]}
      />
      <Animated.View
        testID="slide-page"
        style={[{ flex: 1, backgroundColor: c.card }, page]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
