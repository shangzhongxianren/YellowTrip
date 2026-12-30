import { AdLabel } from "./AdLabel";
import { FullscreenIcon } from "./FullscreenIcon";
import React, { useEffect, useState } from "react";
import {
  AppState,
  useWindowDimensions,
  BackHandler,
  ScrollView,
  StyleSheet,
  View,
  Pressable,
} from "react-native";
import { finishVideoTap } from "../../../monitoring/sentry";
import { useClip } from "../hooks/useClip";
import { VideoView } from "expo-video";
import { useEvent } from "expo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import {
  ChevronRight,
  MapPin,
  MessageCircle,
  Plus,
  Check,
  Play,
  X,
} from "lucide-react-native";
import Svg, { Path, Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import type { Detail } from "@yellow-trip/contract/schemas";
import { useTripNav } from "../../../navigation";
import { useAuthStore } from "../../../auth/store";

import { useUI } from "../../../hooks/useUI";
import { Label, Portrait, Tap, Button, yellow } from "../../../components";
import { BufferStatus } from "./BufferStatus";
import { Timeline } from "./Timeline";
import { FullscreenVideo } from "./FullscreenVideo";

type Playback = ReturnType<typeof useClip>;
// Prepare the stream concurrently with the detail request on a confirmed tap.
// Playback still requires a successful, current detail response.
export function PrepareVideo({
  url,
  children,
}: {
  url?: string;
  children: (playback: Playback) => React.ReactNode;
}) {
  const playback = useClip(
    url ?? "",
    "Video",
    (p) => {
      p.timeUpdateEventInterval = 0.25;
      p.loop = true;
      p.muted = false;
    },
    !!url,
  );
  return children(playback);
}
type Props = {
  available: number;
  playback: Playback;
  revealPlayer: () => void;
  post: Detail;
  clip: Extract<Detail["media"][number], { kind: "video" }>;
  focused: boolean;
  uid?: string;
  fullscreen: boolean;
  setFullscreen: (value: boolean) => void;
  visible: boolean;
  setVisible: (visible: boolean) => void;
  share: () => void;
  follow: () => void;
  like: () => void;
  save: () => void;
  sort: string;
  changeSort: () => void;
  compose: () => void;
  children: React.ReactNode;
};
// Shared 28-point grid. The three holes in the bubble show the video underneath.
const actionPaths = {
  heart:
    "M14 5.8C9.8.8 1.5 2.7 1.5 10.1c0 5.1 5.4 10.2 11.3 15a1.9 1.9 0 0 0 2.4 0c5.9-4.8 11.3-9.9 11.3-15C26.5 2.7 18.2.8 14 5.8Z",
  comment:
    "M14 1.6C7 1.6 1.4 6.4 1.4 12.4S7 23.2 14 23.2v2.5c0 .6.6.9 1.1.6 6.2-3.6 11.5-7.8 11.5-13.9C26.6 6.4 21 1.6 14 1.6Z M6.2 12.6a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0 M12.2 12.6a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0 M18.2 12.6a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0",
  star: "M12.7 2.8Q14 .1 15.3 2.8l3 6.4 7 .7q2.9.3.8 2.4l-5.3 4.9 1.4 7q.5 2.8-2 1.4L14 22l-6.2 3.6q-2.5 1.4-2-1.4l1.4-7-5.3-4.9q-2.1-2.1.8-2.4l7-.7Z",
  share:
    "M15.6 4.7q0-1.8 1.4-.6l9 8.3q1.1 1.1 0 2.2l-9 8.3q-1.4 1.2-1.4-.6v-3.9C9 17.6 5 19 2.6 22.7q-1.1 1.5-1-.4C2 14 6.5 8.9 15.6 8.5Z",
};
function Action({
  horizontal = false,
  label,
  icon,
  count,
  active,
  onPress,
}: {
  horizontal?: boolean;
  label: string;
  icon: keyof typeof actionPaths;
  count?: number;
  active?: string;
  onPress: () => void;
}) {
  const color = active || "white";
  const iconSize = horizontal ? 21 : icon === "share" ? 26 : 28;
  const { size, fontScale } = useUI();
  const countHeight = Math.ceil(size(11) * 1.42 * fontScale);
  const hasCount = count !== undefined && count > 0;
  return (
    <Tap
      accessibilityLabel={hasCount ? `${label}，${count}` : label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={horizontal ? styles.horizontal : styles.action}
    >
      <View style={styles.actionIcon}>
        <Svg width={iconSize} height={iconSize} viewBox="0 0 28 28">
          <Path
            d={actionPaths[icon]}
            fill="#000"
            fillOpacity={0.2}
            translateY={1}
            fillRule="evenodd"
          />
          <Path d={actionPaths[icon]} fill={color} fillRule="evenodd" />
        </Svg>
      </View>
      <View
        style={{
          height: countHeight,
          minWidth: horizontal && hasCount ? 8 : 0,
        }}
      >
        {hasCount && (
          <Label
            size={11}
            lines={1}
            color="white"
            style={[
              styles.shadow,
              { fontWeight: "600", fontVariant: ["tabular-nums"] },
            ]}
          >
            {count}
          </Label>
        )}
      </View>
    </Tap>
  );
}
const noop = () => {};
export function VideoArticle({
  revealPlayer,
  available,
  playback: { player, firstFrame: onFirstFrame, hls, login, denied, retry, ad },
  post,
  clip,
  focused,
  uid,
  fullscreen,
  setFullscreen,
  visible,
  setVisible,
  share,
  follow,
  like,
  save,
  sort,
  changeSort,
  compose,
  children,
}: Props) {
  const { c, width } = useUI(),
    { bottom, top } = useSafeAreaInsets(),
    nav = useTripNav();
  const [paused, pause] = useState(false),
    [expanded, expand] = useState(false),
    [foreground, setForeground] = useState(AppState.currentState === "active");

  const authOpen = useAuthStore((s) => s.open);
  const window = useWindowDimensions();
  const progress = useSharedValue(0);
  const inPlace = Math.abs(window.width - width) < 1;
  const pendingComments = React.useRef(false);
  useEffect(() => {
    if (authOpen || !focused) setFullscreen(false);
  }, [authOpen, focused, setFullscreen]);
  const currentPlayer = React.useRef<typeof player | null>(null);
  React.useLayoutEffect(() => {
    currentPlayer.current = player;
    return () => {
      currentPlayer.current = null;
    };
  }, [player]);
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });
  useEffect(() => {
    if (denied || status === "error") revealPlayer();
  }, [status, revealPlayer, denied]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (focused && foreground && !paused && !authOpen) player.play();
    else player.pause();
  }, [player, focused, foreground, paused, authOpen]);
  const amount = useSharedValue(0);
  const sheetHeight = Math.round(available * 0.62);
  // Keep the native video surface at a constant size during the sheet gesture.
  const { videoTrack } = useEvent(player, "videoTrackChange", {
    videoTrack: player.videoTrack,
  });
  const dims = videoTrack?.size;
  const aspect =
    dims?.width && dims.height
      ? dims.width / dims.height
      : clip.width / clip.height;
  const fitHeight = Math.min(available, width / aspect);
  const startScale =
    aspect < 1
      ? Math.max(1, available / fitHeight, width / (available * aspect))
      : 1;
  const endScale = Math.min(1, (available - sheetHeight - top) / fitHeight);
  const rotate = aspect > 1 && available > width;
  const fullScale = rotate ? Math.min(available / width, width / fitHeight) : 1;
  const playerStyle = useAnimatedStyle(() => {
    const t = inPlace && fullscreen ? progress.value : 0;
    const scale = startScale + (endScale - startScale) * amount.value;
    return {
      transform: [
        { translateY: ((top - sheetHeight) * amount.value) / 2 },
        { rotate: (rotate ? t * 90 : 0) + "deg" },
        { scale: scale + (fullScale - scale) * t },
      ],
    };
  });
  const portraitControls = useAnimatedStyle(() => ({
    opacity: fullscreen ? Math.max(0, 1 - progress.value * 6) : 1,
  }));
  const viewport = useAnimatedStyle(() => ({
    height: available - sheetHeight * amount.value,
  }));
  // The video is centered below the top inset as the comment drawer opens.
  const playPosition = useAnimatedStyle(() => ({
    transform: [{ translateY: (top * amount.value) / 2 }],
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetHeight * (1 - amount.value) }],
  }));
  function open() {
    setVisible(true);
    amount.value = withTiming(1, { duration: 260 });
  }
  const close = React.useCallback(() => {
    amount.value = withTiming(0, { duration: 210 }, (done) => {
      if (done) runOnJS(setVisible)(false);
    });
  }, [amount, setVisible]);
  useEffect(() => {
    if (!focused || !visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [focused, visible, close]);
  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onUpdate((e) => {
      amount.value = Math.max(0, Math.min(1, 1 - e.translationY / sheetHeight));
    })
    .onFinalize((e, success) => {
      if (success && (e.velocityY > 650 || amount.value < 0.65))
        runOnJS(close)();
      else amount.value = withTiming(1, { duration: 180 });
    });
  const { merchant, author, viewer } = post;
  const body =
    post.blocks
      ?.filter((b) => b.type === "text")
      .map((b) => b.value)
      .join("\n") || post.body;
  const caption = [
    post.title,
    body === post.title ? "" : body,
    ...(post.topics ?? []).map((t) => "#" + t),
  ]
    .filter(Boolean)
    .join("  ");
  return (
    <View testID="video-article" style={{ flex: 1, overflow: "hidden" }}>
      <Animated.View style={[viewport, { overflow: "hidden" }]}>
        <Animated.View
          pointerEvents="none"
          collapsable={false}
          style={[
            { height: fitHeight, width, top: (available - fitHeight) / 2 },
            playerStyle,
          ]}
        >
          {(inPlace || !fullscreen) && (
            <VideoView
              player={player}
              onFirstFrameRender={() => {
                if (currentPlayer.current !== player) return;
                onFirstFrame();
                finishVideoTap(post.id);
                revealPlayer();
              }}
              nativeControls={false}
              surfaceType="textureView"
              contentFit="contain"
              style={{ width: "100%", height: "100%" }}
            />
          )}
        </Animated.View>
        {!fullscreen && (
          <Pressable
            accessibilityLabel={paused ? "播放视频" : "暂停视频"}
            style={[StyleSheet.absoluteFill, styles.center]}
            onPress={() => pause(!paused)}
          >
            {ad && <AdLabel player={player} ad={ad} />}
            {denied || status === "error" ? (
              <Button
                label={login ? "登录后播放" : "重试播放"}
                onPress={() => {
                  pause(false);
                  if (hls) return retry();
                  void player
                    .replaceAsync(clip.url)
                    .then(() => {
                      if (currentPlayer.current === player) player.play();
                    })
                    .catch(() => pause(true));
                }}
              />
            ) : status === "loading" && !paused ? (
              <BufferStatus />
            ) : paused ? (
              <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, styles.center, playPosition]}
              >
                <View style={styles.play}>
                  <Play fill="white" color="white" size={24} />
                </View>
                <BufferStatus player={player} paused />
              </Animated.View>
            ) : null}
          </Pressable>
        )}
      </Animated.View>
      {fullscreen && (
        <FullscreenVideo
          ad={ad}
          player={player}
          aspect={aspect}
          post={post}
          pause={pause}
          paused={paused}
          progress={progress}
          inPlace={inPlace}
          exit={() => {
            setFullscreen(false);
            if (pendingComments.current) {
              pendingComments.current = false;
              open();
            }
          }}
          follow={
            uid !== author.id && (
              <Tap
                accessibilityLabel={viewer.isFollowing ? "取消关注" : "关注"}
                hitSlop={8}
                style={[
                  styles.fullFollow,
                  { backgroundColor: viewer.isFollowing ? "white" : yellow },
                ]}
                onPress={follow}
              >
                {viewer.isFollowing ? (
                  <Check size={13} color="black" />
                ) : (
                  <Plus size={14} color="black" />
                )}
              </Tap>
            )
          }
          share={
            <Action horizontal label="转发" icon="share" onPress={share} />
          }
          actions={(close) => (
            <>
              <Action
                horizontal
                label="点赞"
                icon="heart"
                active={viewer.liked ? "#FF405C" : undefined}
                count={post.likeCount}
                onPress={like}
              />
              <Action
                horizontal
                label="查看评论"
                icon="comment"
                count={post.commentCount}
                onPress={() => {
                  pendingComments.current = true;
                  close();
                }}
              />
              <Action
                horizontal
                label="收藏"
                icon="star"
                count={post.saveCount}
                active={viewer.saved ? yellow : undefined}
                onPress={save}
              />
            </>
          )}
        />
      )}
      {!visible && (
        <Animated.View
          style={[StyleSheet.absoluteFill, portraitControls]}
          pointerEvents={fullscreen ? "none" : "box-none"}
          accessibilityElementsHidden={fullscreen}
          importantForAccessibility={
            fullscreen ? "no-hide-descendants" : "auto"
          }
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              bottom: 0,
              width: "100%",
              height: "40%",
            }}
          >
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
                  <Stop offset="0" stopColor="black" stopOpacity={0} />
                  <Stop offset="1" stopColor="black" stopOpacity={0.78} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#shade)" />
            </Svg>
          </View>
          <Tap
            style={[
              styles.round,
              { position: "absolute", right: 12, top: top + 8 },
            ]}
            onPress={() => {
              progress.value = 0;
              pendingComments.current = false;
              setFullscreen(true);
            }}
            accessibilityLabel="全屏播放"
          >
            <FullscreenIcon size={18} />
          </Tap>
          <View
            style={{
              position: "absolute",
              bottom: bottom + 40,
              right: 8,
              gap: 13,
              alignItems: "center",
            }}
          >
            <View style={{ paddingBottom: 11 }}>
              <Tap
                accessibilityLabel="作者主页"
                style={styles.avatar}
                onPress={() => nav.push("Person", { userId: author.id })}
              >
                <Portrait
                  uri={author.avatarUrl}
                  name={author.nickname}
                  size={43}
                />
              </Tap>
              {uid !== author.id && (
                <Tap
                  accessibilityLabel={viewer.isFollowing ? "取消关注" : "关注"}
                  hitSlop={7}
                  style={[
                    styles.follow,
                    { backgroundColor: viewer.isFollowing ? "white" : yellow },
                  ]}
                  onPress={follow}
                >
                  {viewer.isFollowing ? (
                    <Check size={14} color="black" />
                  ) : (
                    <Plus size={16} color="black" />
                  )}
                </Tap>
              )}
            </View>
            <Action
              label="点赞"
              active={viewer.liked ? "#FF405C" : undefined}
              count={post.likeCount}
              icon="heart"
              onPress={like}
            />
            <Action
              label="查看评论"
              count={post.commentCount}
              icon="comment"
              onPress={open}
            />
            <Action
              label="收藏"
              active={viewer.saved ? yellow : undefined}
              count={post.saveCount}
              icon="star"
              onPress={save}
            />
            <Action label="转发" icon="share" onPress={share} />
          </View>
          <View
            style={{
              position: "absolute",
              left: 16,
              right: 74,
              bottom: bottom + 44,
              gap: 8,
            }}
          >
            {merchant && (
              <Tap
                accessibilityLabel={"进入店铺 " + merchant.name}
                onPress={() => nav.push("Shop", { shopId: merchant.id })}
                style={styles.shop}
              >
                <MapPin size={15} color={yellow} />
                <Label
                  size={13}
                  color="white"
                  bold
                  lines={1}
                  style={{ flexShrink: 1 }}
                >
                  {merchant.name}
                </Label>
                <ChevronRight size={13} color="white" />
              </Tap>
            )}
            <Tap onPress={() => nav.push("Person", { userId: author.id })}>
              <Label
                bold
                size={17}
                color="white"
                style={styles.shadow}
                lines={1}
              >
                @{author.nickname}
              </Label>
            </Tap>
            <ScrollView
              style={{ maxHeight: available * 0.28 }}
              scrollEnabled={expanded}
            >
              <Tap
                accessibilityLabel={expanded ? "收起文案" : "展开文案"}
                onPress={() => expand(!expanded)}
              >
                <Label
                  color="white"
                  size={15}
                  style={styles.shadow}
                  lines={expanded ? undefined : 2}
                >
                  {caption}
                </Label>
              </Tap>
            </ScrollView>
            {caption.length > 28 && (
              <Tap onPress={() => expand(!expanded)}>
                <Label bold color="white" size={13}>
                  {expanded ? "收起" : "展开"}
                </Label>
              </Tap>
            )}
          </View>
          <View
            style={{
              position: "absolute",
              left: 15,
              right: 15,
              bottom,
              height: 44,
            }}
          >
            <Timeline compact player={player} hold={noop} reset={noop} />
          </View>
        </Animated.View>
      )}
      {visible && (
        <Animated.View
          testID="video-comments"
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: c.card,
              paddingBottom: bottom + 6,
            },
            sheetStyle,
          ]}
        >
          <GestureDetector gesture={pan}>
            <Animated.View>
              <View
                style={{
                  alignSelf: "center",
                  height: 4,
                  width: 35,
                  borderRadius: 2,
                  backgroundColor: c.line,
                  marginTop: 7,
                }}
              />
              <View className="flex-row items-center px-4 gap-2">
                <Label bold size={16} style={{ flex: 1 }}>
                  评论 {post.commentCount}
                </Label>
                <Button
                  variant="text"
                  size="sm"
                  label={sort === "hot" ? "按热度" : "按时间"}
                  onPress={changeSort}
                />
                <Tap
                  accessibilityLabel="关闭评论"
                  onPress={close}
                  style={{ padding: 10 }}
                >
                  <X size={20} color={c.ink} />
                </Tap>
              </View>
            </Animated.View>
          </GestureDetector>
          {children}
          <Tap
            accessibilityLabel="写评论"
            disabled={!viewer.canComment}
            onPress={compose}
            style={[
              styles.prompt,
              { marginHorizontal: 14, backgroundColor: c.soft },
            ]}
          >
            <Label muted>有什么想法，展开说说</Label>
            <MessageCircle size={18} color={c.sub} />
          </Tap>
        </Animated.View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  prompt: {
    height: 43,
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  shadow: {
    textShadowColor: "#0009",
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 1 },
  },
  round: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0005",
  },
  play: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0005",
  },
  fullFollow: {
    width: 21,
    height: 21,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  horizontal: {
    minWidth: 40,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
  },
  action: { alignItems: "center", gap: 2, minWidth: 48, minHeight: 44 },
  actionIcon: { height: 28, alignItems: "center", justifyContent: "center" },
  avatar: { borderRadius: 30, borderWidth: 2, borderColor: "white" },
  follow: {
    position: "absolute",
    bottom: 0,
    alignSelf: "center",
    width: 22,
    height: 22,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  shop: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
    paddingHorizontal: 9,
    gap: 5,
    borderRadius: 9,
    backgroundColor: "#242424B0",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: "hidden",
  },
});
