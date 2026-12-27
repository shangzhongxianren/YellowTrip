import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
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
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Check,
  Share2,
  Star,
  Play,
  X,
  Volume2,
  VolumeX,
} from "lucide-react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import type { Detail } from "@yellow-trip/contract/schemas";
import { useTripNav } from "../../../navigation";
import { useAuthStore } from "../../../auth/store";
import { useTrip } from "../../../store";
import { useUI } from "../../../hooks/useUI";
import { Label, Portrait, Tap, Button, yellow } from "../../../components";
import { Timeline } from "./InlineVideo";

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
      p.muted = useTrip.getState().videoMuted;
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
  back: () => void;
  share: () => void;
  follow: () => void;
  like: () => void;
  save: () => void;
  sort: string;
  changeSort: () => void;
  onOpenComments: () => void;
  compose: () => void;
  children: React.ReactNode;
};
function Action({
  label,
  icon: Symbol,
  count,
  active,
  onPress,
}: {
  label: string;
  icon: typeof Heart;
  count: number;
  active?: string;
  onPress: () => void;
}) {
  const color = active || "white";
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={styles.action}
    >
      <Symbol size={31} strokeWidth={1.8} color={color} fill={color} />
      <Label bold size={12} color="white" style={styles.shadow}>
        {count || (label === "查看评论" ? "评论" : label)}
      </Label>
    </Tap>
  );
}
const noop = () => {};
export function VideoArticle({
  revealPlayer,
  available,
  playback: { player, firstFrame: onFirstFrame },
  post,
  clip,
  focused,
  uid,
  back,
  share,
  follow,
  like,
  save,
  sort,
  changeSort,
  onOpenComments,
  compose,
  children,
}: Props) {
  const { c, width } = useUI(),
    { bottom, top } = useSafeAreaInsets(),
    nav = useTripNav();
  const [paused, pause] = useState(false),
    [expanded, expand] = useState(false),
    [visible, setVisible] = useState(false),
    [foreground, setForeground] = useState(AppState.currentState === "active");

  const authOpen = useAuthStore((s) => s.open);
  const muted = useTrip((s) => s.videoMuted),
    setMuted = useTrip((s) => s.setVideoMuted);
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
    if (status === "error") revealPlayer();
  }, [status, revealPlayer]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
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
  const playerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: ((top - sheetHeight) * amount.value) / 2 },
      { scale: startScale + (endScale - startScale) * amount.value },
    ],
  }));
  const viewport = useAnimatedStyle(() => ({
    height: available - sheetHeight * amount.value,
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetHeight * (1 - amount.value) }],
  }));
  function open() {
    onOpenComments();
    setVisible(true);
    amount.value = withTiming(1, { duration: 260 });
  }
  const close = React.useCallback(() => {
    amount.value = withTiming(0, { duration: 210 }, (done) => {
      if (done) runOnJS(setVisible)(false);
    });
  }, [amount]);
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
          style={[{ height: available, width }, playerStyle]}
        >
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
        </Animated.View>
        <Pressable
          accessibilityLabel={paused ? "播放视频" : "暂停视频"}
          style={[StyleSheet.absoluteFill, styles.center]}
          onPress={() => pause(!paused)}
        >
          {status === "error" ? (
            <Button
              label="重试播放"
              onPress={() => {
                pause(false);
                void player
                  .replaceAsync(clip.url)
                  .then(() => {
                    if (currentPlayer.current === player) player.play();
                  })
                  .catch(() => pause(true));
              }}
            />
          ) : status === "loading" ? (
            <ActivityIndicator color={yellow} />
          ) : paused ? (
            <View style={styles.play}>
              <Play fill="white" color="white" size={32} />
            </View>
          ) : null}
        </Pressable>
      </Animated.View>
      {!visible && (
        <>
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
          <View
            className="absolute left-3 right-3 flex-row gap-2"
            style={{ top: top + 8 }}
            pointerEvents="box-none"
          >
            <Tap style={styles.round} onPress={back} accessibilityLabel="返回">
              <ChevronLeft color="white" />
            </Tap>
            <View pointerEvents="none" className="flex-1" />
            <Tap
              style={styles.round}
              accessibilityLabel={muted ? "解除静音" : "静音"}
              onPress={() => setMuted(!muted)}
            >
              {muted ? (
                <VolumeX size={19} color="white" />
              ) : (
                <Volume2 size={19} color="white" />
              )}
            </Tap>
            <Tap
              style={styles.round}
              onPress={share}
              accessibilityLabel="分享文章"
            >
              <Share2 size={19} color="white" />
            </Tap>
          </View>
          <View
            style={{
              position: "absolute",
              bottom: bottom + 60,
              right: 8,
              gap: 16,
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
              icon={Heart}
              onPress={like}
            />
            <Action
              label="查看评论"
              count={post.commentCount}
              icon={MessageCircle}
              onPress={open}
            />
            <Action
              label="收藏"
              active={viewer.saved ? yellow : undefined}
              count={post.saveCount}
              icon={Star}
              onPress={save}
            />
          </View>
          <View
            style={{
              position: "absolute",
              left: 16,
              right: 74,
              bottom: bottom + 65,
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
              bottom: bottom + 8,
              height: 44,
            }}
          >
            {paused ? (
              <Timeline player={player} hold={noop} reset={noop} />
            ) : (
              <Tap
                accessibilityLabel="打开评论"
                onPress={open}
                style={styles.prompt}
              >
                <Label color="#FFFFFFBA">说点什么…</Label>
                <MessageCircle color="white" size={17} />
              </Tap>
            )}
          </View>
        </>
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
    padding: 15,
    paddingLeft: 18,
    borderRadius: 36,
    backgroundColor: "#0005",
  },
  action: { alignItems: "center", gap: 3, minWidth: 48 },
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
  prompt: {
    height: 43,
    backgroundColor: "#FFFFFF20",
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
