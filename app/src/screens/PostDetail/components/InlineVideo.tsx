import { useSharedValue } from "react-native-reanimated";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useClip } from "../hooks/useClip";
import { VideoView } from "expo-video";
import { useEvent } from "expo";
import Animated, { FadeIn } from "react-native-reanimated";
import { Timeline } from "./Timeline";
import { FullscreenVideo } from "./FullscreenVideo";
import type { Detail } from "@yellow-trip/contract/schemas";
import Svg, { Path } from "react-native-svg";

import { useTrip } from "../../../store";
import type { VideoViewport } from "../hooks/useVideoViewport";

export function InlineVideo({
  id,
  url,
  post,
  ratio,
  videos,
}: {
  id: string;
  url: string;
  post: Detail;
  ratio: number;
  videos: VideoViewport;
}) {
  const muted = useTrip((s) => s.videoMuted);
  const setMuted = useTrip((s) => s.setVideoMuted);
  const { player, firstFrame, load } = useClip(
    url,
    "PostDetail",
    (p) => {
      p.timeUpdateEventInterval = 0.25;
      p.muted = muted;
      p.loop = true;
    },
    videos.near.includes(id) || videos.active === id,
  );
  const { videoTrack } = useEvent(player, "videoTrackChange", {
    videoTrack: player.videoTrack,
  });
  const dimensions = videoTrack?.size;
  const [paused, pause] = useState(false);
  const progress = useSharedValue(0);
  const source = useRef<View>(null);
  const [origin, setOrigin] = useState<{
    width: number;
    height: number;
    x: number;
    y: number;
  }>();
  const full = !!origin;
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const active = videos.active === id;
  const measure = videos.measure;
  useEffect(() => () => measure(id), [id, measure]);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (full ? !paused : active) player.play();
    else player.pause();
    setShown(false);
    return () => clearTimeout(timer.current);
  }, [player, active, full, paused]);
  function reveal() {
    clearTimeout(timer.current);
    setShown(true);
    timer.current = setTimeout(() => setShown(false), 3000);
  }
  return (
    <View
      ref={source}
      collapsable={false}
      onLayout={(event) => measure(id, event)}
      style={{
        width: "100%",
        aspectRatio:
          dimensions?.width && dimensions.height
            ? dimensions.width / dimensions.height
            : ratio,
        maxHeight: videos.height ? Math.max(1, videos.height - 8) : undefined,
        backgroundColor: "#101113",
        overflow: "hidden",
        borderRadius: 10,
      }}
    >
      {full && (
        <FullscreenVideo
          player={player}
          aspect={
            dimensions?.width && dimensions.height
              ? dimensions.width / dimensions.height
              : ratio
          }
          post={post}
          paused={paused}
          pause={pause}
          progress={progress}
          origin={origin}
          exit={() => setOrigin(undefined)}
          muted={muted}
          toggleMute={() => setMuted(!muted)}
        />
      )}
      {load && !full && (
        <VideoView
          onFirstFrameRender={firstFrame}
          player={player}
          nativeControls={false}
          contentFit="contain"
          surfaceType="textureView"
          style={{ width: "100%", height: "100%" }}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown ? "隐藏视频控件" : "显示视频控件"}
        style={StyleSheet.absoluteFill}
        onPress={() => (shown ? setShown(false) : reveal())}
      />
      <View pointerEvents="box-none" style={styles.bar}>
        {shown && (
          <Animated.View
            pointerEvents="none"
            entering={FadeIn.duration(140)}
            style={styles.backdrop}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? "解除静音" : "静音"}
          hitSlop={6}
          style={[styles.button, !shown && styles.solo]}
          onPress={() => {
            player.muted = !muted;
            setMuted(!muted);
            if (active && !player.playing) player.play();
          }}
        >
          <Svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="M11 4 5.5 9H2v6h3.5L11 20Z" />
            <Path
              d={
                muted
                  ? "m16 9 6 6m0-6-6 6"
                  : "M15 8q4 4 0 8M18.5 4.5q7.5 7.5 0 15"
              }
            />
          </Svg>
        </Pressable>
        {shown && (
          <>
            <Timeline
              player={player}
              hold={() => clearTimeout(timer.current)}
              reset={reveal}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="全屏播放"
              hitSlop={6}
              style={styles.button}
              onPress={() => {
                pause(false);
                source.current?.measureInWindow((x, y, width, height) => {
                  if (!width || !height) return;
                  progress.value = 0;
                  setOrigin({ x, y, width, height });
                });
              }}
            >
              <Svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7" />
              </Svg>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    bottom: 2,
    height: 44,
    left: 8,
    right: 8,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 2,
  },
  solo: {
    borderRadius: 22,
    backgroundColor: "#10131A99",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#FFFFFF33",
  },
  button: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 4,
    height: 36,
    backgroundColor: "rgba(14, 17, 24, 0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#FFFFFF2B",
    borderRadius: 18,
  },
});
