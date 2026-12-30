import React, { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { VideoPlayer } from "expo-video";
import { useEventListener } from "expo";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Label, yellow } from "../../../components";
import { clock } from "../../../videoTime";

export function Timeline({
  compact = false,
  showThumb = !compact,
  player,
  hold,
  reset,
}: {
  compact?: boolean;
  showThumb?: boolean;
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
  const buffered = useSharedValue({ from: 0, to: 0 });
  const rangeStart = useRef(player.currentTime);
  const pendingSeek = useRef<{ target: number; at: number } | null>(null);
  const emphasis = useSharedValue(0);
  const preview = useSharedValue(-1);
  const dragging = useRef(false);

  useEventListener(
    player,
    "timeUpdate",
    ({ currentTime, bufferedPosition }) => {
      if (activePlayer.current !== player || dragging.current) return;
      const total = player.duration;
      if (!Number.isFinite(currentTime)) return;
      const seek = pendingSeek.current;
      if (seek) {
        // Native events queued before the seek can arrive after release.
        // Allow a bounded delay for keyframe rounding and end-of-clip loops.
        const elapsed = Date.now() - seek.at;
        if (elapsed < 1200 && Math.abs(currentTime - seek.target) > 0.75)
          return;
        // ExoPlayer briefly reports zero even for a fully loaded clip.
        if (elapsed < 500 && !(bufferedPosition > currentTime)) return;
        pendingSeek.current = null;
      }
      if (Number.isFinite(total) && total > 0) {
        const end =
          Number.isFinite(bufferedPosition) && bufferedPosition > currentTime
            ? Math.min(total, bufferedPosition)
            : currentTime;
        rangeStart.current = Math.min(rangeStart.current, currentTime);
        // A sliding stream only confirms data ahead of the playhead.
        // Keep the known span when the entire clip has already loaded.
        const from = end === total ? rangeStart.current : currentTime;
        buffered.value = { from: from / total, to: end / total };
        progress.value = Math.min(1, currentTime / total);
      } else {
        buffered.value = { from: 0, to: 0 };
        progress.value = 0;
      }
      setTime(Math.floor(currentTime));
    },
  );
  // Gesture callbacks may arrive on JS after the screen or source has changed.
  const activePlayer = useRef<VideoPlayer | null>(null);
  React.useLayoutEffect(() => {
    activePlayer.current = player;
    dragging.current = false;
    pendingSeek.current = null;
    rangeStart.current = player.currentTime;
    buffered.value = { from: 0, to: 0 };
    progress.value =
      player.duration > 0 ? player.currentTime / player.duration : 0;
    setTime(Math.floor(player.currentTime));
    return () => {
      activePlayer.current = null;
    };
  }, [player, buffered, progress]);

  function start() {
    if (activePlayer.current !== player) return;
    dragging.current = true;
    hold();
  }
  function finish(fraction: number) {
    if (activePlayer.current !== player) return;
    dragging.current = false;
    const total = player.duration;
    if (fraction >= 0 && Number.isFinite(total) && total > 0) {
      const target = total * fraction;
      pendingSeek.current = { target, at: Date.now() };
      const range = buffered.value;
      if (fraction < range.from || fraction > range.to) {
        rangeStart.current = target;
        buffered.value = { from: fraction, to: fraction };
      }
      progress.value = fraction;
      player.currentTime = target;
      setTime(Math.floor(target));
    } else {
      progress.value = duration > 0 ? player.currentTime / duration : 0;
      setTime(Math.floor(player.currentTime));
    }
    reset();
  }

  // Move the handle on the UI thread. Only seek the native decoder on release.
  function fractionAt(x: number) {
    "worklet";
    if (width.value <= 0 || !Number.isFinite(x)) return -1;
    return Math.max(0, Math.min(1, x / width.value));
  }
  function move(x: number) {
    "worklet";
    const fraction = fractionAt(x);
    if (fraction < 0) return;
    progress.value = fraction;
    const seconds = Math.floor(progress.value * duration);
    if (seconds !== preview.value) {
      preview.value = seconds;
      scheduleOnRN(setTime, seconds);
    }
  }
  // Only an activated drag owns the preview. A failed pan must not undo a tap.
  const pan = (
    compact
      ? Gesture.Pan().minDistance(4)
      : Gesture.Pan().activeOffsetX([-3, 3]).failOffsetY([-8, 8])
  )
    .onStart((e) => {
      emphasis.value = withTiming(1, { duration: 100 });
      scheduleOnRN(start);
      move(e.x);
    })
    .onUpdate((e) => move(e.x))
    .onEnd((e, success) => {
      emphasis.value = withTiming(0, { duration: 150 });
      preview.value = -1;
      scheduleOnRN(finish, success ? fractionAt(e.x) : -1);
    });
  const tap = Gesture.Tap()
    .maxDuration(60000)
    .maxDistance(8)
    .onEnd((e, ok) => {
      if (ok) scheduleOnRN(finish, fractionAt(e.x));
    });
  const track = useAnimatedStyle(() => ({
    height: (compact ? 2 : 3) + 4 * emphasis.value,
  }));
  const bufferStyle = useAnimatedStyle(() => {
    const { from, to } = buffered.value;
    return { width: progress.value >= from ? width.value * to : 0 };
  });
  const fill = useAnimatedStyle(() => ({
    width: width.value * progress.value,
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [
      { translateX: width.value * progress.value },
      { scale: showThumb ? 0.55 + 0.45 * emphasis.value : emphasis.value },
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
      <GestureDetector gesture={Gesture.Race(pan, tap)} touchAction="pan-y">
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
            <Animated.View style={[styles.buffer, bufferStyle]} />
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

const styles = StyleSheet.create({
  timeline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    paddingHorizontal: 3,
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
  buffer: {
    position: "absolute",
    left: 0,
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#FFFFFFAD",
  },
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
