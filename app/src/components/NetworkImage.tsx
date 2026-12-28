import React, { useEffect, useState } from "react";
import { Image, type ImageProps } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useUI } from "../hooks/useUI";

function Pulse() {
  const { c, dark } = useUI();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduced)
      opacity.value = withRepeat(withTiming(0.4, { duration: 720 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <View
      pointerEvents="none"
      testID="image-skeleton"
      style={[StyleSheet.absoluteFill, { backgroundColor: c.soft }]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: dark ? "#444852" : "#D5D9DF" },
          style,
        ]}
      />
    </View>
  );
}

export function ImageSkeleton({ immediate = false }: { immediate?: boolean }) {
  const [visible, show] = useState(false);
  useEffect(() => {
    if (immediate) return;
    const timer = setTimeout(() => show(true), 300);
    return () => clearTimeout(timer);
  }, [immediate]);
  return immediate || visible ? <Pulse /> : null;
}

type Props = Pick<
  ImageProps,
  "contentFit" | "onLoad" | "onDisplay" | "onError"
> & {
  uri: string;
  style?: StyleProp<ViewStyle>;
  fallback?: React.ReactNode;
  immediate?: boolean;
  // For private inline photos, use a short message ID instead of the base64 payload.
  imageId?: string;
};

export function NetworkImage(props: Props) {
  return <ImageSlot key={props.imageId ?? props.uri} {...props} />;
}

function ImageSlot({
  uri,
  style,
  contentFit = "cover",
  onLoad,
  onDisplay,
  onError,
  fallback,
  immediate,
}: Props) {
  const [state, set] = useState<"pending" | "ready" | "failed">("pending");
  const remote = /^https?:\/\//i.test(uri);
  return (
    <View style={[styles.slot, style]}>
      {!uri || state === "failed" ? (
        fallback
      ) : (
        <Image
          style={StyleSheet.absoluteFill}
          source={{ uri }}
          cachePolicy={remote ? "memory-disk" : "none"}
          recyclingKey={remote ? uri : undefined}
          contentFit={contentFit}
          onLoad={onLoad}
          onDisplay={() => {
            set("ready");
            onDisplay?.();
          }}
          onError={(event) => {
            set("failed");
            onError?.(event);
          }}
        />
      )}
      {!!uri && state === "pending" && <ImageSkeleton immediate={immediate} />}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
