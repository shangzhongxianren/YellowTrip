import Animated, {
  useReducedMotion,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  cancelAnimation,
  Easing,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import React from "react";
import { useTrip } from "../store";
import { typography } from "../typography";
import { View, type ViewStyle } from "react-native";
import { useUI } from "../hooks/useUI";

// Mount the slot immediately; only the placeholder paint is delayed.
export function Skeleton({
  style,
  immediate = false,
}: {
  style?: ViewStyle;
  immediate?: boolean;
}) {
  const { c } = useUI();
  const [visible, show] = React.useState(immediate);
  React.useEffect(() => {
    if (immediate) return;
    const timer = setTimeout(() => show(true), 300);
    return () => clearTimeout(timer);
  }, [immediate]);
  return (
    <View
      testID="skeleton"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { backgroundColor: c.line, borderRadius: 5, opacity: visible ? 1 : 0 },
        style,
      ]}
    />
  );
}
export function CommentSkeleton({ reply = false }: { reply?: boolean }) {
  const size = reply ? 22 : 30;
  return (
    <View
      className="flex-row pr-3"
      style={{ paddingLeft: reply ? 0 : 12, gap: 6, minHeight: 86 }}
    >
      <Skeleton
        style={{
          width: size,
          height: size,
          marginTop: reply ? 11 : 7,
          borderRadius: size / 2,
        }}
      />
      <View className="flex-1 gap-2 pt-3">
        <Skeleton style={{ height: 14, width: "32%" }} />
        <Skeleton style={{ height: 16, width: "92%" }} />
        <Skeleton style={{ height: 11, width: "48%" }} />
      </View>
    </View>
  );
}

function Shimmer({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion(),
    progress = useSharedValue(0);
  const { width, dark } = useUI();
  const id = "shine" + React.useId().replace(/[^a-z0-9]/gi, "");
  React.useEffect(() => {
    if (reduce) return;
    progress.value = withRepeat(
      withTiming(1, { duration: 1300, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [progress, reduce]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: width * (progress.value * 2 - 1) }],
  }));
  return (
    <View
      pointerEvents="none"
      accessibilityState={{ busy: true }}
      style={{ overflow: "hidden" }}
    >
      {children}
      {!reduce && (
        <Animated.View
          style={[
            { position: "absolute", top: 0, bottom: 0, width: "100%" },
            style,
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={id} x1="0%" x2="100%" y1="40%" y2="60%">
                <Stop offset="0" stopColor="white" stopOpacity={0} />
                <Stop
                  offset=".5"
                  stopColor="white"
                  stopOpacity={dark ? 0.08 : 0.48}
                />
                <Stop offset="1" stopColor="white" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={"url(#" + id + ")"} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

export function CategorySkeleton() {
  const { size, fontScale } = useUI();
  const large = useTrip((s) => s.large);
  const font = size(13 * (large ? 1.2 : 1));
  // Match the 13pt Choice label, padding and minimum touch height.
  const height = Math.round(font * 1.42) * fontScale + 16;
  return (
    <Shimmer>
      <View
        testID="category-skeleton"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 44,
        }}
      >
        {[2, 4, 4, 4, 3, 4].map((length, i) => (
          <Skeleton
            key={i}
            immediate
            style={{
              width: length * font * fontScale + 28,
              height,
              borderRadius: 10,
            }}
          />
        ))}
      </View>
    </Shimmer>
  );
}

export function RowSkeleton({
  kind = "compact",
  rows = 1,
}: {
  kind?: "massage" | "guide" | "compact" | "person";
  rows?: number;
}) {
  const wide = kind === "massage" || kind === "guide",
    person = kind === "person";
  const { c } = useUI();
  return (
    <Shimmer>
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={{
            marginHorizontal: 18,
            marginVertical: 10,
            backgroundColor: c.card,
            borderRadius: 14,
            padding: wide ? 0 : 12,
            gap: 12,
            flexDirection: wide ? "column" : "row",
            alignItems: "center",
          }}
        >
          <Skeleton
            immediate
            style={
              wide
                ? {
                    width: "100%",
                    aspectRatio: kind === "guide" ? 1.93 : 2.09,
                    borderRadius: 14,
                  }
                : {
                    width: person ? 44 : 76,
                    aspectRatio: 1,
                    borderRadius: person ? 22 : 12,
                  }
            }
          />
          <View
            style={{
              gap: 12,
              ...(wide
                ? { width: "100%" as const, paddingBottom: 16 }
                : { flex: 1 }),
            }}
          >
            <Skeleton immediate style={{ width: "72%", height: 15 }} />
            <Skeleton immediate style={{ width: "46%", height: 12 }} />
          </View>
        </View>
      ))}
    </Shimmer>
  );
}

export function FeedSkeleton({
  single,
  inset = 18,
  rows = 1,
  offsets,
}: {
  single: boolean;
  inset?: number;
  rows?: number;
  offsets?: number[];
}) {
  const top = Math.min(0, ...(offsets ?? []));
  return (
    <View style={{ marginTop: top }}>
      <Shimmer>
        <View
          style={{
            paddingHorizontal: inset,
            paddingVertical: 12,
            flexDirection: "row",
            gap: 12,
          }}
        >
          {Array.from({ length: single ? 1 : 2 }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                gap: 12,
                paddingTop: (offsets?.[i] ?? 0) - top,
              }}
            >
              {Array.from({ length: rows }, (_, n) => (
                <FeedSlot key={n} single={single} />
              ))}
            </View>
          ))}
        </View>
      </Shimmer>
    </View>
  );
}
function FeedSlot({ single }: { single: boolean }) {
  const { c, size, fontScale } = useUI();
  return (
    <View
      style={{
        borderRadius: 14,
        backgroundColor: c.card,
        overflow: "hidden",
      }}
    >
      {single && (
        <View className="flex-row p-3 items-center gap-2">
          <Skeleton
            immediate
            style={{ width: 32, height: 32, borderRadius: 16 }}
          />
          <Skeleton immediate style={{ height: 14, width: "36%" }} />
        </View>
      )}
      <Skeleton
        immediate
        style={{ width: "100%", aspectRatio: 1, borderRadius: 14 }}
      />
      <View
        style={{
          marginHorizontal: 10,
          marginTop: 9,
          height:
            Math.ceil(size(typography.card[1]) * fontScale) * (single ? 1 : 2),
          gap: 6,
          justifyContent: "center",
        }}
      >
        <Skeleton immediate style={{ height: size(14), width: "92%" }} />
        {!single && (
          <Skeleton immediate style={{ height: size(14), width: "60%" }} />
        )}
      </View>
      <View className="flex-row gap-1 items-center px-2" style={{ height: 44 }}>
        <Skeleton
          immediate
          style={{ height: 20, width: 20, borderRadius: 10 }}
        />
        <Skeleton immediate style={{ width: "48%", height: 12 }} />
      </View>
    </View>
  );
}
