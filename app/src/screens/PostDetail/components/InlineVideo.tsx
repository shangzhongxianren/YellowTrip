import React, { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { useVideoPlayer, VideoView, type VideoPlayer } from "expo-video";
import { useEvent } from "expo";
import Svg, { Path } from "react-native-svg";
import { Label, yellow } from "../../../components";
import { useTrip } from "../../../store";
import type { VideoViewport } from "../hooks/useVideoViewport";

function clock(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

function Timeline({
  player,
  reset,
}: {
  player: VideoPlayer;
  reset: () => void;
}) {
  const [width, setWidth] = useState(0);
  const { currentTime } = useEvent(player, "timeUpdate", {
    currentTime: player.currentTime,
    bufferedPosition: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
  });
  const duration = player.duration;
  useEffect(() => {
    player.timeUpdateEventInterval = 0.5;
    return () => {
      player.timeUpdateEventInterval = 0;
    };
  }, [player]);
  return (
    <View style={styles.timeline}>
      <Label size={11} color="white" style={styles.time}>
        {clock(currentTime)}
      </Label>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel="播放进度"
        style={{ flex: 1, height: 36, justifyContent: "center" }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) => {
          const touch = e.nativeEvent as typeof e.nativeEvent & {
            offsetX?: number;
          };
          const x = touch.locationX ?? touch.offsetX;
          if (
            width &&
            Number.isFinite(x) &&
            Number.isFinite(duration) &&
            duration > 0
          )
            player.currentTime = duration * Math.max(0, Math.min(1, x / width));
          reset();
        }}
      >
        <View
          pointerEvents="none"
          style={{ height: 3, borderRadius: 2, backgroundColor: "#FFFFFF66" }}
        >
          <View
            style={{
              height: 3,
              borderRadius: 2,
              backgroundColor: yellow,
              width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%`,
            }}
          />
        </View>
      </Pressable>
      <Label size={11} color="white" style={styles.time}>
        {clock(duration)}
      </Label>
    </View>
  );
}

export function InlineVideo({
  id,
  url,
  ratio,
  videos,
}: {
  id: string;
  url: string;
  ratio: number;
  videos: VideoViewport;
}) {
  const muted = useTrip((s) => s.videoMuted);
  const setMuted = useTrip((s) => s.setVideoMuted);
  const player = useVideoPlayer(url, (p) => {
    p.muted = muted;
    p.loop = true;
  });
  const { videoTrack } = useEvent(player, "videoTrackChange", {
    videoTrack: player.videoTrack,
  });
  const dimensions = videoTrack?.size;
  const view = useRef<VideoView>(null);
  const [full, setFull] = useState(false);
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const active = videos.active === id;
  const measure = videos.measure;
  useEffect(() => () => measure(id), [id, measure]);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (active || full) player.play();
    else player.pause();
    setShown(false);
    return () => clearTimeout(timer.current);
  }, [player, active, full]);
  function reveal() {
    clearTimeout(timer.current);
    setShown(true);
    timer.current = setTimeout(() => setShown(false), 3000);
  }
  async function expand() {
    try {
      await view.current?.enterFullscreen();
    } catch {
      Alert.alert("暂时无法全屏播放");
    }
  }
  return (
    <View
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
      <VideoView
        ref={view}
        player={player}
        nativeControls={full}
        allowsFullscreen
        contentFit="contain"
        surfaceType="textureView"
        style={{ width: "100%", height: "100%" }}
        onFullscreenEnter={() => setFull(true)}
        onFullscreenExit={() => setFull(false)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown ? "隐藏视频控件" : "显示视频控件"}
        style={StyleSheet.absoluteFill}
        onPress={() => (shown ? setShown(false) : reveal())}
      />
      <View pointerEvents="box-none" style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? "解除静音" : "静音"}
          hitSlop={6}
          style={styles.button}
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
            <Timeline player={player} reset={reveal} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="全屏播放"
              hitSlop={6}
              style={styles.button}
              onPress={expand}
            >
              <Svg
                width={17}
                height={17}
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />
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
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  button: {
    backgroundColor: "#0008",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  timeline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    height: 28,
    paddingHorizontal: 10,
    backgroundColor: "#0008",
    borderRadius: 14,
  },
  time: { fontVariant: ["tabular-nums"] },
});
