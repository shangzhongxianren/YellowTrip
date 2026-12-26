import React from "react";
import { Dimensions } from "react-native";

import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  useReducedMotion,
} from "react-native-reanimated";
import type { StackScreenProps } from "@react-navigation/stack";
import { measureCard, sourceViews, type Routes } from "../../../navigation";
import { useUI } from "../../../hooks/useUI";

export function useCoverTransition(
  { route, navigation }: StackScreenProps<Routes, "PostDetail">,
  header: number,
) {
  const { origin, post } = route.params;
  const { width } = useUI();
  const reduced = useReducedMotion();
  const moving = useSharedValue(
    !reduced && origin.width > 0 && origin.height > 0,
  );
  const frame = useSharedValue(origin),
    progress = useSharedValue(0);
  const exiting = React.useRef(false),
    allow = React.useRef(false);
  const sheet = useAnimatedStyle(() => ({
    opacity: reduced ? progress.value : Math.min(1, progress.value * 1.7),
  }));
  const content = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : Math.max(0, (progress.value - 0.62) / 0.38),
  }));
  const mediaStyle = useAnimatedStyle(() => ({
    opacity: moving.value ? 0 : 1,
  }));
  // Keep the image at its decoded size. Scale the clip and compensate the image aspect ratio.
  const photo = useAnimatedStyle(() => {
    const k = 1 - progress.value,
      r = frame.value;
    const w = width + (r.width - width) * k,
      h = width + (r.height - width) * k;
    return {
      transform: [
        { scaleX: Math.max(w, h) / Math.max(1, w) },
        { scaleY: Math.max(w, h) / Math.max(1, h) },
      ],
    };
  });
  const cover = useAnimatedStyle(() => {
    const t = progress.value,
      r = frame.value;
    return {
      position: "absolute",
      overflow: "hidden",
      opacity: moving.value ? 1 : 0,
      width,
      height: width,
      top: header,
      left: 0,
      transform: [
        { translateX: (r.x + (r.width - width) / 2) * (1 - t) },
        { translateY: (r.y - header + (r.height - width) / 2) * (1 - t) },
        { scaleX: 1 + (r.width / width - 1) * (1 - t) },
        { scaleY: 1 + (r.height / width - 1) * (1 - t) },
      ],
      borderRadius: (9 * (1 - t) * width) / Math.max(1, r.width),
    };
  });
  React.useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (exiting.current) return;
      progress.value = withTiming(
        1,
        { duration: 260, easing: Easing.inOut(Easing.cubic) },
        (done) => {
          if (done) moving.value = false;
        },
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [progress, moving]);
  React.useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (allow.current) return;
        e.preventDefault();
        if (exiting.current) return;
        exiting.current = true;
        const finish = () => {
          allow.current = true;
          navigation.dispatch(e.data.action);
        };
        const key = route.params.sourceKey,
          node = sourceViews.get(key);
        let started = false;
        const play = (valid: boolean) => {
          if (started) return;
          started = true;
          moving.value = valid;
          progress.value = withTiming(
            0,
            { duration: valid ? 265 : 150, easing: Easing.out(Easing.quad) },
            (done) => {
              if (done) runOnJS(finish)();
            },
          );
        };
        if (!node || reduced) {
          play(false);
          return;
        }
        const timeout = setTimeout(() => play(false), 120);
        measureCard(
          node,
          ({ x, y, width: w, height: h }) => {
            clearTimeout(timeout);
            if (started) return;
            if (
              !w ||
              !h ||
              sourceViews.get(key) !== node ||
              y + h <= 0 ||
              y >= Dimensions.get("window").height
            ) {
              play(false);
              return;
            }
            frame.value = {
              x,
              y,
              width: w,
              height: h,
            };
            play(true);
          },
          () => {
            clearTimeout(timeout);
            play(false);
          },
        );
      }),
    [
      navigation,
      post,
      width,
      reduced,
      progress,
      frame,
      moving,
      route.params.sourceKey,
    ],
  );
  return { mediaStyle, sheet, cover, photo, content };
}
