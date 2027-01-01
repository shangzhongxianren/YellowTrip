import React from "react";
import {
  ScrollView,
  View,
  type ScrollViewProps,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withRepeat,
  cancelAnimation,
  useReducedMotion,
} from "react-native-reanimated";
import Svg, { ClipPath, Defs, Path, Rect, G } from "react-native-svg";
import { useUI, yellow } from "../hooks/useUI";

const mark =
  "M15 22.6H36Q38 22.6 39.4 24.5L50.7 40.5 42 53Q40.6 55 37.6 55 35 55 33.4 53L14.4 24.5Q13.2 22.6 15 22.6ZM31 80H46Q48 80 49.4 78L86.5 24Q87.4 22.6 85.7 22.6H70Q66.5 22.6 64.8 25L29.5 78Q28.4 80 31 80Z";
const Paint = Animated.createAnimatedComponent(Rect);
const threshold = 76;
type Combined = ReturnType<typeof Gesture.Simultaneous>;
function Scroll({
  gesture,
  ref,
  ...props
}: ScrollViewProps & { gesture: Combined; ref?: React.Ref<ScrollView> }) {
  return (
    <GestureDetector gesture={gesture} touchAction="pan-y">
      <ScrollView {...props} ref={ref} bounces={false} overScrollMode="never" />
    </GestureDetector>
  );
}
type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;
type Query = { isFetching: boolean; refetch: () => Promise<unknown> };
export function usePullRefresh(
  query: Query,
  identity: string,
  swipe?: ReturnType<typeof Gesture.Pan>,
  onScroll?: (e: ScrollEvent) => void,
  enabled = true,
) {
  const y = useSharedValue(0),
    pull = useSharedValue(0),
    busy = useSharedValue(false),
    shine = useSharedValue(0);
  const reduce = useReducedMotion();
  const current = React.useRef(query);
  current.current = query;
  const epoch = React.useRef<symbol | null>(null);
  React.useEffect(() => {
    const token = Symbol();
    epoch.current = token;
    y.value = 0;
    pull.value = 0;
    busy.value = false;
    shine.value = 0;
    return () => {
      epoch.current = null;
      cancelAnimation(shine);
      cancelAnimation(pull);
    };
  }, [identity, y, pull, busy, shine]);
  const refresh = React.useCallback(async () => {
    const id = epoch.current;
    try {
      if (!current.current.isFetching) {
        if (!reduce)
          shine.value = withRepeat(
            withTiming(1, { duration: 1000 }),
            -1,
            false,
          );
        await Promise.all([
          current.current.refetch(),
          new Promise((resolve) => setTimeout(resolve, 480)),
        ]);
      }
    } finally {
      if (id === epoch.current) {
        cancelAnimation(shine);
        shine.value = 0;
        pull.value = withTiming(0, { duration: 230 }, () => {
          busy.value = false;
        });
      }
    }
  }, [busy, pull, shine, reduce]);
  const gesture = React.useMemo(() => {
    const native = Gesture.Native();
    if (swipe) native.simultaneousWithExternalGesture(swipe);
    const pan = Gesture.Pan()
      .enabled(enabled)
      .activeOffsetY(9)
      .failOffsetY(-6)
      .failOffsetX([-18, 18])
      .maxPointers(1)
      .onTouchesDown((_, state) => {
        if (y.value > 1 || busy.value) state.fail();
      })
      .onUpdate((e) => {
        if (busy.value) return;
        const distance = y.value > 1 ? 0 : Math.max(0, e.translationY * 0.62);
        pull.value = Math.min(
          112,
          distance,
          threshold + Math.max(0, distance - threshold) * 0.25,
        );
      })
      .onFinalize((_, success) => {
        if (busy.value || pull.value <= 0) return;
        if (success && pull.value >= threshold && y.value <= 1) {
          busy.value = true;
          pull.value = withTiming(threshold, { duration: 150 });
          runOnJS(refresh)();
        } else pull.value = withTiming(0, { duration: 180 });
      });
    return Gesture.Simultaneous(native, pan);
  }, [enabled, swipe, pull, busy, y, refresh]);
  const scroll = React.useCallback(
    (e: ScrollEvent) => {
      y.value = e.nativeEvent.contentOffset.y;
      onScroll?.(e);
    },
    [y, onScroll],
  );
  const renderScrollComponent = React.useCallback(
    (props: ScrollViewProps) => <Scroll {...props} gesture={gesture} />,
    [gesture],
  );
  return {
    pull,
    shine,
    list: { onScroll: scroll, scrollEventThrottle: 16, renderScrollComponent },
  };
}

export function PullFrame({
  motion,
  children,
  inset = 0,
}: {
  motion: ReturnType<typeof usePullRefresh>;
  children: React.ReactNode;
  inset?: number;
}) {
  const { c } = useUI();
  const { pull, shine } = motion;
  const id = "brand" + React.useId().replace(/[^a-z0-9]/gi, "");
  const move = useAnimatedStyle(() => ({
    transform: [{ translateY: pull.value }],
  }));
  const slot = useAnimatedStyle(() => ({ height: pull.value }));
  const scale = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          0.6 +
          0.4 * Math.min(1, pull.value / threshold) +
          0.05 * Math.sin(shine.value * Math.PI * 2),
      },
    ],
  }));
  const fill = useAnimatedProps(() => ({
    y: 82 - 62 * Math.min(1, pull.value / threshold),
  }));
  const sweep = useAnimatedProps(() => ({ x: -30 + 145 * shine.value }));
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <Animated.View style={[{ flex: 1 }, move]}>{children}</Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: inset,
            left: 0,
            right: 0,
            backgroundColor: c.card,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          },
          slot,
        ]}
      >
        <Animated.View style={scale}>
          <Svg width={38} height={32} viewBox="7 15 86 72">
            <Defs>
              <ClipPath id={id}>
                <Path d={mark} />
              </ClipPath>
            </Defs>
            <Path d={mark} fill={c.line} />
            <G clipPath={"url(#" + id + ")"}>
              <Paint
                width={100}
                height={100}
                fill={yellow}
                animatedProps={fill}
              />
              <Paint
                width={14}
                height={100}
                fill="white"
                opacity={0.55}
                animatedProps={sweep}
              />
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
