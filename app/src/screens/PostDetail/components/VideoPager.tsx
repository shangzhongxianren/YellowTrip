import React from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";
import type { Card } from "@yellow-trip/contract/schemas";
import { useTrip } from "../../../store";
import { useAuthStore } from "../../../auth/store";
import { api, regionLocale } from "../../../api/client";
import { Photo } from "../../../components";

export function useVideoQueue(first: Card) {
  const city = useTrip((s) => s.city);
  const uid = useAuthStore((s) => s.session?.userId);
  const [selected, select] = React.useState<Card>();
  const current = selected ?? first;
  const { data } = useQuery({
    queryKey: ["videoQueue", city, regionLocale, uid],
    enabled: !!first.video,
    queryFn: () =>
      api.feed({ surface: "video", regionId: city, mode: "city", limit: "30" }),
    staleTime: 60000,
  });
  const videos = [
    first,
    ...(data?.items ?? []).filter((item) => item.video && item.id !== first.id),
  ];
  const index = videos.findIndex((item) => item.id === current.id);
  return {
    current,
    paged: !!selected,
    previous: index < 0 ? first : videos[index - 1],
    next: videos[index + 1],
    select,
  };
}

type Props = React.PropsWithChildren<{
  queue: ReturnType<typeof useVideoQueue>;
  height: number;
  enabled: boolean;
}>;

// Keep only one native player mounted. Neighbours use their first frame during the drag.
export function VideoPager({ queue, height, enabled, children }: Props) {
  const { previous, next, select } = queue;
  const offset = useSharedValue(0);
  const switching = useSharedValue(false);
  const hasNext = !!next,
    hasPrevious = !!previous;
  const change = (forward: boolean) => {
    const target = forward ? next : previous;
    if (target) select(target);
  };
  const gesture = Gesture.Pan()
    .enabled(enabled && (hasNext || hasPrevious))
    .hitSlop({ bottom: -150, top: -64 })
    .activeOffsetY([-14, 14])
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      if (switching.value) return;
      offset.value = Math.max(
        hasNext ? -height : 0,
        Math.min(hasPrevious ? height : 0, e.translationY),
      );
    })
    .onFinalize((e, success) => {
      if (switching.value) return;
      const y = offset.value;
      const commit =
        success &&
        Math.abs(y) > 12 &&
        (Math.abs(y) > height * 0.18 || Math.sign(y) * e.velocityY > 650);
      switching.value = commit;
      offset.value = withTiming(
        commit ? Math.sign(y) * height : 0,
        { duration: 180 },
        (done) => {
          if (done && commit) runOnJS(change)(y < 0);
        },
      );
    });
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));
  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.container} collapsable={false}>
        <Animated.View style={[styles.page, motion]}>
          {previous && <Poster post={previous} top={-height} />}
          {children}
          {next && <Poster post={next} top={height} />}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Poster({ post, top }: { post: Card; top: number }) {
  const { width, height, url } = post.cover;
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { top, height: Math.abs(top), justifyContent: "center" },
      ]}
    >
      <View
        style={
          width < height
            ? styles.page
            : { width: "100%", aspectRatio: width / height }
        }
      >
        <Photo uri={url} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, overflow: "hidden", backgroundColor: "black" },
  page: { flex: 1 },
});
