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
  safeTop: number,
  post: Routes["PostDetail"]["post"],
  paged: boolean,
) {
  const { origin } = route.params;
  // SlidePage owns both directions for recommendations, including video paging.
  const slide = route.params.transition === "slide";
  const { width, height } = useUI();
  const [viewport, measureViewport] = React.useState(height);
  const aspect = post.cover.width / post.cover.height;
  const targetHeight = post.video
    ? aspect < 1
      ? viewport
      : Math.min(viewport, width / aspect)
    : width;
  const top = post.video ? (viewport - targetHeight) / 2 : header;
  const reduced = useReducedMotion();
  const video = post.video;
  // Card positions are relative to Home below the inset. Only video draws edge to edge.
  const originOffset = video ? safeTop : 0;
  const [entered, setEntered] = React.useState(
    slide || !video || reduced || paged || !origin.width || !origin.height,
  );
  const [waitingForFrame, setWaitingForFrame] = React.useState(!!video);
  const posterOpacity = useSharedValue(video ? 1 : 0);
  const revealPlayer = React.useCallback(() => {
    setWaitingForFrame(false);
    if (!exiting.current)
      posterOpacity.value = withTiming(0, { duration: reduced ? 0 : 90 });
  }, [posterOpacity, reduced]);
  const moving = useSharedValue(
    !slide && !paged && !reduced && origin.width > 0 && origin.height > 0,
  );
  const frame = useSharedValue(origin),
    progress = useSharedValue(slide || (video && paged) ? 1 : 0);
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
    const k = !moving.value && video ? 0 : 1 - progress.value,
      r = frame.value;
    const w = width + (r.width - width) * k,
      h = targetHeight + (r.height - targetHeight) * k;
    const scale = Math.max(w / width, h / targetHeight);
    return {
      transform: [
        { scaleX: (scale * width) / Math.max(1, w) },
        { scaleY: (scale * targetHeight) / Math.max(1, h) },
      ],
    };
  });
  const cover = useAnimatedStyle(() => {
    const t = !moving.value && video ? 1 : progress.value,
      r = frame.value;
    return {
      position: "absolute",
      overflow: "hidden",
      opacity: moving.value ? 1 : posterOpacity.value,
      width,
      height: targetHeight,
      top,
      left: 0,
      transform: [
        { translateX: (r.x + (r.width - width) / 2) * (1 - t) },
        {
          translateY:
            (r.y + originOffset - top + (r.height - targetHeight) / 2) *
            (1 - t),
        },
        { scaleX: 1 + (r.width / width - 1) * (1 - t) },
        { scaleY: 1 + (r.height / targetHeight - 1) * (1 - t) },
      ],
      borderRadius: (9 * (1 - t) * width) / Math.max(1, r.width),
    };
  });
  React.useEffect(() => {
    if (slide) return;
    const raf = requestAnimationFrame(() => {
      if (exiting.current) return;
      progress.value = withTiming(
        1,
        {
          duration: 260,
          easing: video
            ? Easing.bezier(0.2, 0.75, 0.25, 1)
            : Easing.inOut(Easing.cubic),
        },
        (done) => {
          if (done) {
            moving.value = false;
            if (video) runOnJS(setEntered)(true);
          }
        },
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [progress, moving, video, slide]);
  React.useEffect(
    () =>
      slide
        ? undefined
        : navigation.addListener("beforeRemove", (e) => {
            if (allow.current) return;
            e.preventDefault();
            if (exiting.current) return;
            exiting.current = true;
            const finish = () => {
              allow.current = true;
              navigation.dispatch(e.data.action);
            };
            const key = route.params.sourceKey,
              node =
                post.id === route.params.post.id
                  ? sourceViews.get(key)
                  : undefined;
            let started = false;
            const play = (valid: boolean) => {
              if (started) return;
              started = true;
              posterOpacity.value = 0;
              moving.value = valid;
              progress.value = withTiming(
                0,
                {
                  duration: valid ? 265 : 150,
                  easing: Easing.out(Easing.quad),
                },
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
      slide,
      post,
      width,
      reduced,
      progress,
      frame,
      moving,
      posterOpacity,
      route.params.post.id,
      route.params.sourceKey,
    ],
  );
  return {
    viewport,
    measureViewport,
    entered,
    waitingForFrame,
    revealPlayer,
    mediaStyle,
    sheet,
    cover,
    photo,
    content,
  };
}
