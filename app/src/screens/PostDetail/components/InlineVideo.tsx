import { AdLabel } from "./AdLabel";
import { Button } from "../../../components";
import { useSharedValue } from "react-native-reanimated";
import { FullscreenIcon } from "./FullscreenIcon";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useClip } from "../hooks/useClip";
import { VideoView } from "expo-video";
import { useEvent } from "expo";
import Animated, { FadeIn } from "react-native-reanimated";
import { useBufferedPlayback } from "../hooks/useBufferedPlayback";
import { BufferStatus } from "./BufferStatus";
import { Timeline } from "./Timeline";
import { FullscreenVideo } from "./FullscreenVideo";
import type { Detail } from "@yellow-trip/contract/schemas";
import Svg, { Path } from "react-native-svg";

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
  const { muted, setMuted } = videos;
  const { player, firstFrame, load, denied, login, retry, ad, hls } = useClip(
    url,
    "PostDetail",
    (p) => {
      p.timeUpdateEventInterval = 0.25;
      p.muted = muted;
      p.loop = true;
    },
    videos.near.includes(id) || videos.active === id,
  );
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });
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
  const bufferPercent = useBufferedPlayback(
    player,
    !denied && (full ? !paused : active),
  );
  useEffect(() => {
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
          bufferPercent={bufferPercent}
          ad={ad}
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
      {!full && bufferPercent !== null && (
        <BufferStatus percent={bufferPercent} />
      )}
      {ad && !full && <AdLabel player={player} ad={ad} />}
      {load && (denied || (hls && status === "error")) && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: "center", alignItems: "center" },
          ]}
        >
          <Button label={login ? "登录后播放" : "重试播放"} onPress={retry} />
        </View>
      )}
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
            if (active && bufferPercent === null && !player.playing)
              player.play();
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
              <FullscreenIcon size={18} />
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
