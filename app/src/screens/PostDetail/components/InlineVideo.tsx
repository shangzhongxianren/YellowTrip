import React, { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { useClip } from "../hooks/useClip";
import { VideoView, type VideoPlayer } from "expo-video";
import { useEvent, useEventListener } from "expo";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Path } from "react-native-svg";
import { Label, yellow } from "../../../components";
import { useTrip } from "../../../store";
import type { VideoViewport } from "../hooks/useVideoViewport";

function clock(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}

export function Timeline({
  compact = false,
  player,
  hold,
  reset,
}: {
  compact?: boolean;
  player: VideoPlayer;
  hold: () => void;
  reset: () => void;
}) {
  const [time, setTime] = useState(Math.floor(player.currentTime));
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const width = useSharedValue(0);
  const progress = useSharedValue(
    duration > 0 ? player.currentTime / duration : 0,
  );
  const emphasis = useSharedValue(0);
  const preview = useSharedValue(-1);
  const dragging = useRef(false);

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    if (activePlayer.current !== player || dragging.current) return;
    if (player.duration > 0)
      progress.value = Math.min(1, currentTime / player.duration);
    setTime(Math.floor(currentTime));
  });
  // Gesture callbacks may arrive on JS after the screen or source has changed.
  const activePlayer = useRef<VideoPlayer | null>(null);
  React.useLayoutEffect(() => {
    activePlayer.current = player;
    return () => {
      activePlayer.current = null;
    };
  }, [player]);

  function start() {
    if (activePlayer.current !== player) return;
    dragging.current = true;
    hold();
  }
  function finish(fraction: number) {
    if (activePlayer.current !== player) return;
    dragging.current = false;
    if (fraction >= 0 && duration > 0) {
      progress.value = fraction;
      player.currentTime = duration * fraction;
      setTime(Math.floor(duration * fraction));
    } else {
      progress.value = duration > 0 ? player.currentTime / duration : 0;
      setTime(Math.floor(player.currentTime));
    }
    reset();
  }

  // Move the handle on the UI thread. Only seek the native decoder on release.
  function move(x: number) {
    "worklet";
    if (width.value <= 0 || !Number.isFinite(x)) return;
    progress.value = Math.max(0, Math.min(1, x / width.value));
    const seconds = Math.floor(progress.value * duration);
    if (seconds !== preview.value) {
      preview.value = seconds;
      scheduleOnRN(setTime, seconds);
    }
  }
  const pan = (
    compact
      ? Gesture.Pan().minDistance(0)
      : Gesture.Pan().activeOffsetX([-3, 3]).failOffsetY([-8, 8])
  )
    .onBegin((e) => {
      emphasis.value = withTiming(1, { duration: 100 });
      scheduleOnRN(start);
      move(e.x);
    })
    .onUpdate((e) => move(e.x))
    .onFinalize((_, success) => {
      emphasis.value = withTiming(0, { duration: 150 });
      preview.value = -1;
      scheduleOnRN(finish, success ? progress.value : -1);
    });
  const tap = Gesture.Tap()
    .maxDuration(60000)
    .maxDistance(8)
    .onEnd((e, ok) => {
      if (ok && width.value > 0) {
        move(e.x);
        scheduleOnRN(finish, progress.value);
      }
    });
  const track = useAnimatedStyle(() => ({
    height: (compact ? 2 : 3) + 4 * emphasis.value,
  }));
  const fill = useAnimatedStyle(() => ({
    width: width.value * progress.value,
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [
      { translateX: width.value * progress.value },
      { scale: compact ? emphasis.value : 0.55 + 0.45 * emphasis.value },
    ],
  }));
  const bubble = useAnimatedStyle(() => ({
    opacity: emphasis.value,
    transform: [
      {
        translateX: compact
          ? Math.min(
              width.value - 14,
              Math.max(14, width.value * progress.value),
            )
          : width.value * progress.value,
      },
      { translateY: 6 * (1 - emphasis.value) },
    ],
  }));
  const elapsed = useAnimatedStyle(() => ({ opacity: 1 - emphasis.value }));
  return (
    <View style={styles.timeline}>
      {!compact && (
        <Animated.View style={elapsed}>
          <Label size={11} color="white" style={styles.time}>
            {clock(time)}
          </Label>
        </Animated.View>
      )}
      <GestureDetector
        gesture={compact ? pan : Gesture.Race(pan, tap)}
        touchAction="pan-y"
      >
        <View
          accessibilityRole="adjustable"
          accessibilityLabel="播放进度"
          accessibilityValue={{ min: 0, max: Math.floor(duration), now: time }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (duration <= 0) return;
            const fraction = Math.min(
              1,
              Math.max(
                0,
                (time + (nativeEvent.actionName === "increment" ? 5 : -5)) /
                  duration,
              ),
            );
            finish(fraction);
          }}
          style={{ flex: 1, height: 44, justifyContent: "center" }}
          onLayout={(e) => {
            width.value = e.nativeEvent.layout.width;
          }}
        >
          <Animated.View pointerEvents="none" style={[styles.track, track]}>
            <Animated.View style={[styles.fill, fill]} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.thumb, thumb]} />
          <Animated.View pointerEvents="none" style={[styles.bubble, bubble]}>
            <Label size={12} bold color="#17191D" style={styles.time}>
              {clock(time)}
            </Label>
          </Animated.View>
        </View>
      </GestureDetector>
      {!compact && (
        <Label size={11} color="#FFFFFFDD" style={styles.time}>
          {clock(duration)}
        </Label>
      )}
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
      {load && (
        <VideoView
          onFirstFrameRender={firstFrame}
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
              onPress={expand}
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
  timeline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    paddingHorizontal: 3,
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
  bubble: {
    position: "absolute",
    top: -31,
    left: -26,
    width: 52,
    height: 26,
    borderRadius: 13,
    backgroundColor: yellow,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  track: { borderRadius: 4, backgroundColor: "#FFFFFF52" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: yellow },
  thumb: {
    position: "absolute",
    left: -9,
    top: 13,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "white",
    borderColor: yellow,
    borderWidth: 3,
  },
  time: { fontVariant: ["tabular-nums"], fontWeight: "600" },
});
