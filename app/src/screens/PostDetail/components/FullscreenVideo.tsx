import { AdLabel } from "./AdLabel";
import { FullscreenIcon } from "./FullscreenIcon";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { VideoWindow } from "../../../components/VideoWindow";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  Easing,
  runOnJS,
  type SharedValue,
} from "react-native-reanimated";
import { VideoView, type VideoPlayer } from "expo-video";
import {
  ChevronLeft,
  Lock,
  LockOpen,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import type { Detail } from "@yellow-trip/contract/schemas";
import { Tap, Label, Portrait, yellow } from "../../../components";
import { useEvent } from "expo";
import { BufferStatus } from "./BufferStatus";
import { Timeline } from "./Timeline";

type Props = {
  ad?: { at: number; length: number };
  player: VideoPlayer;
  aspect: number;
  post: Detail;
  paused: boolean;
  pause: (value: boolean) => void;
  exit: () => void;
  progress: SharedValue<number>;
  inPlace?: boolean;
  origin?: { x: number; y: number; width: number; height: number };
  actions?: (close: () => void) => React.ReactNode;
  follow?: React.ReactNode;
  share?: React.ReactNode;
  muted?: boolean;
  toggleMute?: () => void;
};

export function FullscreenVideo({
  ad,
  player,
  aspect,
  post,
  paused,
  pause,
  exit: finish,
  progress,
  inPlace,
  origin,
  actions,
  follow,
  share,
  muted,
  toggleMute,
}: Props) {
  const window = useWindowDimensions();
  const [bounds, setBounds] = useState({
    width: window.width,
    height: window.height,
  });
  const rotate = aspect > 1 && bounds.height > bounds.width;
  const width = rotate ? bounds.height : bounds.width;
  const height = rotate ? bounds.width : bounds.height;
  const mediaWidth = Math.min(width, height * aspect);
  const mediaHeight = mediaWidth / aspect;
  const closing = useRef(false);
  useEffect(() => {
    if (!closing.current)
      progress.value = withTiming(1, {
        duration: 340,
        easing: Easing.inOut(Easing.cubic),
      });
  }, [progress]);
  const exit = () => {
    if (closing.current) return;
    closing.current = true;
    progress.value = withTiming(
      0,
      { duration: 290, easing: Easing.inOut(Easing.cubic) },
      (done) => {
        if (done) runOnJS(finish)();
      },
    );
  };
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const visibility = useSharedValue(1);
  const controls = useAnimatedStyle(() => ({
    opacity: visibility.value * Math.max(0, (progress.value - 0.86) / 0.14),
  }));
  const media = useAnimatedStyle(() => {
    const remaining = 1 - progress.value;
    const scale = origin
      ? Math.min(origin.width / mediaWidth, origin.height / mediaHeight)
      : 0.7;
    return {
      transform: [
        {
          translateX: origin
            ? (origin.x + (origin.width - bounds.width) / 2) * remaining
            : 0,
        },
        {
          translateY: origin
            ? (origin.y + (origin.height - bounds.height) / 2) * remaining
            : 0,
        },
        { rotate: (rotate ? 90 * progress.value : 0) + "deg" },
        { scale: 1 + (scale - 1) * remaining },
      ],
    };
  });
  const insets = useSafeAreaInsets();
  const gutter = Math.max(
    16,
    rotate
      ? Math.max(insets.top, insets.bottom)
      : Math.max(insets.left, insets.right),
  );
  const top = rotate ? 14 : Math.max(14, insets.top);
  const bottom = rotate ? 8 : Math.max(8, insets.bottom);
  const [shown, show] = useState(true);
  useEffect(() => {
    visibility.value = withTiming(shown ? 1 : 0, { duration: 150 });
  }, [shown, visibility]);
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });
  const buffering = status === "loading" && !paused;
  const [locked, lock] = useState(false);
  const [speedMenu, menu] = useState(false);
  const [speed, setSpeed] = useState(player.playbackRate);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hold = useCallback(() => clearTimeout(timer.current), []);
  const reset = useCallback(() => {
    hold();
    if ((!paused || locked) && !speedMenu)
      timer.current = setTimeout(() => show(false), 3200);
  }, [hold, paused, locked, speedMenu]);
  useEffect(() => {
    if (shown) reset();
    return hold;
  }, [shown, reset, hold]);
  function toggle() {
    if (speedMenu) {
      menu(false);
      return;
    }
    show(!shown);
  }
  const side = width > 540 ? gutter + 12 : gutter;
  return (
    <VideoWindow exit={exit}>
      <View
        style={styles.root}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0)
            setBounds((prev) =>
              prev.width === width && prev.height === height
                ? prev
                : { width, height },
            );
        }}
      >
        {!inPlace && (
          <>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: "#060608" },
                backdrop,
              ]}
            />
            <Animated.View
              style={[
                {
                  position: "absolute",
                  width: mediaWidth,
                  height: mediaHeight,
                },
                media,
              ]}
            >
              <VideoView
                player={player}
                nativeControls={false}
                surfaceType="textureView"
                contentFit="contain"
                style={{ width: "100%", height: "100%" }}
              />
            </Animated.View>
          </>
        )}

        {ad && <AdLabel player={player} ad={ad} />}
        {/* Draw in window coordinates so Android never clips a rotated SVG. */}
        <Animated.View style={[StyleSheet.absoluteFill, controls]}>
          {!locked && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width={bounds.width} height={bounds.height}>
                <Defs>
                  <LinearGradient
                    id="controls"
                    x1={rotate ? "100%" : "0%"}
                    y1="0"
                    x2="0"
                    y2={rotate ? "0%" : "100%"}
                  >
                    <Stop offset="0" stopColor="#000" stopOpacity={0.65} />
                    <Stop offset="0.33" stopColor="#000" stopOpacity={0} />
                    <Stop offset="0.61" stopColor="#000" stopOpacity={0} />
                    <Stop offset="1" stopColor="#000" stopOpacity={0.78} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#controls)" />
              </Svg>
            </View>
          )}
          <View
            testID="fullscreen-video"
            style={[
              {
                position: "absolute",
                left: (bounds.width - width) / 2,
                top: (bounds.height - height) / 2,
                width,
                height,
                transform: [{ rotate: rotate ? "90deg" : "0deg" }],
              },
            ]}
          >
            <Pressable
              accessibilityLabel={shown ? "隐藏全屏控件" : "显示全屏控件"}
              style={StyleSheet.absoluteFill}
              onPress={toggle}
            />
            <View
              style={StyleSheet.absoluteFill}
              pointerEvents={shown ? "box-none" : "none"}
              accessibilityElementsHidden={!shown}
              importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
            >
              {!locked && (
                <>
                  <View
                    style={[
                      styles.header,
                      { top, left: side - 10, right: side - 8 },
                    ]}
                    pointerEvents="box-none"
                  >
                    <Tap
                      accessibilityLabel="退出全屏"
                      style={styles.button}
                      onPress={exit}
                    >
                      <ChevronLeft color="white" size={26} />
                    </Tap>
                    <View style={{ flex: 1, gap: 3 }} pointerEvents="box-none">
                      <Label
                        lines={1}
                        bold
                        color="white"
                        size={15}
                        style={styles.text}
                      >
                        {post.title}
                      </Label>
                      <View style={styles.row}>
                        <Portrait
                          uri={post.author.avatarUrl}
                          name={post.author.nickname}
                          size={23}
                        />
                        <Label
                          size={12}
                          color="white"
                          lines={1}
                          style={[styles.text, { flexShrink: 1 }]}
                        >
                          {post.author.nickname}
                        </Label>
                        {follow}
                      </View>
                    </View>
                    {share}
                  </View>
                  <View
                    pointerEvents="box-none"
                    style={[StyleSheet.absoluteFill, styles.center]}
                  >
                    <Tap
                      accessibilityLabel={paused ? "播放视频" : "暂停视频"}
                      style={[styles.play, buffering && { opacity: 0 }]}
                      onPress={() => pause(!paused)}
                    >
                      {paused ? (
                        <Play color="white" fill="white" size={30} />
                      ) : (
                        <Pause color="white" fill="white" size={26} />
                      )}
                    </Tap>
                  </View>
                  <View
                    style={[styles.footer, { left: side, right: side, bottom }]}
                    pointerEvents="box-none"
                  >
                    <View style={{ height: 44 }}>
                      <Timeline
                        compact
                        showThumb
                        player={player}
                        hold={hold}
                        reset={reset}
                      />
                    </View>
                    <View style={styles.row}>
                      {actions?.(exit)}
                      <View style={{ flex: 1 }} />
                      <Tap
                        accessibilityLabel="播放倍速"
                        onPress={() => menu(!speedMenu)}
                        style={styles.rate}
                      >
                        <Label size={13} bold color="white">
                          {speed === 1 ? "倍速" : speed + "×"}
                        </Label>
                      </Tap>
                      <Tap
                        accessibilityLabel="还原播放窗口"
                        onPress={exit}
                        style={styles.button}
                      >
                        <FullscreenIcon size={20} restore />
                      </Tap>
                    </View>
                  </View>
                  {speedMenu && (
                    <View
                      style={[
                        styles.options,
                        { right: side, bottom: bottom + 81 },
                      ]}
                    >
                      {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                        <Tap
                          key={rate}
                          accessibilityLabel={rate + "倍速"}
                          style={styles.option}
                          onPress={() => {
                            player.playbackRate = rate;
                            setSpeed(rate);
                            menu(false);
                          }}
                        >
                          <Label
                            bold
                            color={rate === speed ? yellow : "white"}
                            size={13}
                          >
                            {rate}×
                          </Label>
                        </Tap>
                      ))}
                    </View>
                  )}
                </>
              )}
              <View
                style={{
                  position: "absolute",
                  right: side,
                  top: height / 2 - (toggleMute && !locked ? 47 : 21),
                  gap: 10,
                }}
              >
                <Tap
                  accessibilityLabel={locked ? "解锁控件" : "锁定控件"}
                  style={styles.circle}
                  onPress={() => {
                    menu(false);
                    lock(!locked);
                    show(locked);
                  }}
                >
                  {locked ? (
                    <Lock size={18} color={yellow} />
                  ) : (
                    <LockOpen size={18} color="white" />
                  )}
                </Tap>
                {toggleMute && !locked && (
                  <Tap
                    accessibilityLabel={muted ? "解除静音" : "静音"}
                    style={styles.circle}
                    onPress={() => {
                      toggleMute();
                      reset();
                    }}
                  >
                    {muted ? (
                      <VolumeX size={19} color="white" />
                    ) : (
                      <Volume2 size={19} color="white" />
                    )}
                  </Tap>
                )}
              </View>
            </View>
          </View>
        </Animated.View>
        {(buffering ||
          (paused &&
            status === "readyToPlay" &&
            shown &&
            !locked &&
            !speedMenu)) && (
          <BufferStatus player={player} paused={paused} rotate={rotate} />
        )}
      </View>
    </VideoWindow>
  );
}
const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,

    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  footer: { position: "absolute" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { justifyContent: "center", alignItems: "center" },
  button: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  play: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0005",
  },
  text: {
    textShadowColor: "#0009",
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  circle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#FFFFFF33",
    backgroundColor: "#11131A66",
    justifyContent: "center",
    alignItems: "center",
  },
  rate: {
    minWidth: 48,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF1C",
    borderRadius: 19,
    paddingHorizontal: 12,
  },
  options: {
    position: "absolute",
    paddingHorizontal: 6,
    flexDirection: "row",
    backgroundColor: "#18181CEE",
    borderRadius: 18,
  },
  option: {
    width: 46,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
});
