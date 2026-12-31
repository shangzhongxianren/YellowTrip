import React from "react";
import { feedCard, gap } from "../screens/Home/helpers/layout";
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

export function FeedSkeleton({
  single,
  rows = 1,
}: {
  single: boolean;
  rows?: number;
}) {
  return (
    <View style={{ padding: gap, gap }}>
      {Array.from({ length: rows }, (_, index) => (
        <FeedSkeletonRow key={index} single={single} />
      ))}
    </View>
  );
}

function FeedSkeletonRow({ single }: { single: boolean }) {
  const { c, size, fontScale } = useUI();
  return (
    <View style={{ flexDirection: "row", gap }}>
      {Array.from({ length: single ? 1 : 2 }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            borderRadius: feedCard.radius,
            backgroundColor: c.card,
            overflow: "hidden",
          }}
        >
          {single && (
            <View className="flex-row p-3 items-center gap-2">
              <Skeleton style={{ width: 32, height: 32, borderRadius: 16 }} />
              <Skeleton style={{ height: 14, width: "36%" }} />
            </View>
          )}
          <Skeleton
            style={{
              width: "100%",
              aspectRatio: 1,
              borderRadius: feedCard.coverRadius,
            }}
          />
          <View
            style={{
              ...feedCard.titleInset,
              height:
                Math.ceil(size(typography.card[1]) * fontScale) *
                (single ? 1 : 2),
              gap: 6,
              justifyContent: "center",
            }}
          >
            <Skeleton style={{ height: size(14), width: "92%" }} />
            {!single && <Skeleton style={{ height: size(14), width: "60%" }} />}
          </View>
          <View
            className="flex-row gap-1 items-center px-3"
            style={{ height: feedCard.footerHeight }}
          >
            <Skeleton style={{ height: 20, width: 20, borderRadius: 10 }} />
            <Skeleton style={{ width: "48%", height: 12 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
