import { NetworkImage } from "../../components/NetworkImage";
import { useVisit } from "../../history";
import { useBodyPaint } from "../../monitoring/Page";
import { businessError } from "@yellow-trip/contract/schemas";
import { SlidePage } from "../../components/SlidePage";
import React, { useRef } from "react";
import { ChevronLeft } from "lucide-react-native";
import { View, StyleSheet, Share, Platform, Alert } from "react-native";
import { usePosition } from "../../location";
import { useIsFocused } from "@react-navigation/native";
import { AppState } from "react-native";
import { guard, useAuthStore } from "../../auth/store";
import { CommentSkeleton } from "../../components/Skeleton";
import Animated from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import type { StackScreenProps } from "@react-navigation/stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Reply } from "@yellow-trip/contract/schemas";
import type { Routes } from "../../navigation";
import { useUI } from "../../hooks/useUI";
import { api } from "../../api/client";
import { postOptions } from "../../queries/post";
import { useLike, optimisticLike, useSave } from "../../queries/useReaction";
import {
  OfficialBadge,
  Portrait,
  Label,
  Photo,
  Icon,
  IconButton,
  Tap,
  Button,
  ListEnd,
} from "../../components";
import { useCoverTransition } from "./hooks/useCoverTransition";
import { useComments } from "./hooks/useComments";
import { useVideoViewport } from "./hooks/useVideoViewport";
import { BufferStatus } from "./components/BufferStatus";
import { PrepareVideo, VideoArticle } from "./components/VideoArticle";
import { Review } from "./components/Review";
import { CommentRow } from "./components/CommentRow";

import { VideoPager, useVideoQueue } from "./components/VideoPager";

type ScreenProps = StackScreenProps<Routes, "PostDetail">;
export default function PostDetail(props: ScreenProps) {
  const queue = useVideoQueue(props.route.params.post);
  const detail = <Detail key={queue.current.id} {...props} queue={queue} />;
  return props.route.params.transition === "slide" ? (
    <SlidePage>{detail}</SlidePage>
  ) : (
    detail
  );
}
function Detail(
  props: ScreenProps & { queue: ReturnType<typeof useVideoQueue> },
) {
  const post = props.queue.current,
    id = post.id;
  const { c, width, fontScale } = useUI(),
    header = Math.max(48, Math.ceil(34 * fontScale + 10)),
    insets = useSafeAreaInsets();
  const {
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
  } = useCoverTransition(props, header, insets.top, post, props.queue.paged);
  const cache = useQueryClient();
  const point = usePosition((s) => s.point),
    uid = useAuthStore((s) => s.session?.userId),
    focused = useIsFocused();
  const videos = useVideoViewport(focused);
  const detail = useQuery({
    ...postOptions(post, point, uid),
    // Keep the public player and the open sheet mounted while login refreshes viewer state.
    placeholderData: (previous, query) =>
      uid && previous?.video && previous.id === id && !query?.queryKey[3]
        ? previous
        : undefined,
  });
  useBodyPaint(post.video ? "Video" : "PostDetail", detail.dataUpdatedAt);
  useVisit(
    detail.isSuccess && !detail.isPlaceholderData && focused ? post : undefined,
  );
  const like = useLike(id);
  const save = useSave(id);
  const p = React.useMemo(() => {
    const likedPost = detail.data && optimisticLike(detail.data, like.active);
    return likedPost &&
      save.isPending &&
      save.variables !== likedPost.viewer.saved
      ? {
          ...likedPost,
          viewer: { ...likedPost.viewer, saved: save.variables },
          saveCount: Math.max(
            0,
            likedPost.saveCount + (save.variables ? 1 : -1),
          ),
        }
      : likedPost;
  }, [detail.data, like.active, save.isPending, save.variables]);
  const author = p?.author ?? post.author;
  React.useEffect(() => {
    const proof = p?.viewId;
    if (!proof || !focused) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule(state: string) {
      clearTimeout(timer);
      if (state === "active")
        timer = setTimeout(
          () => void api.view(id, proof!).catch(() => {}),
          3200,
        );
    }
    schedule(AppState.currentState);
    const sub = AppState.addEventListener("change", schedule);
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [id, focused, p?.viewId]);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [drawerVisible, setDrawerVisible] = React.useState(false);
  const comments = useComments(id, uid),
    list = useRef<LegendListRef>(null);
  const openedFromMessage = useRef(false);
  React.useEffect(() => {
    if (
      !props.route.params.openComments ||
      openedFromMessage.current ||
      !entered ||
      !focused ||
      !p ||
      id !== props.route.params.post.id
    )
      return;
    if (p.video) {
      openedFromMessage.current = true;
      setDrawerVisible(true);
      return;
    }
    if (!comments.rows.length) return;
    const frame = requestAnimationFrame(() => {
      openedFromMessage.current = true;
      void list.current?.scrollToIndex({ index: 0, animated: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [props.route.params, entered, focused, p, id, comments.rows.length]);
  const follow = useMutation({
    mutationFn: () => api.follow(author.id, !p?.viewer.isFollowing),
    onSuccess: () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: ["post"] }),
        cache.invalidateQueries({ queryKey: ["person"] }),
        cache.invalidateQueries({ queryKey: ["connections"] }),
        cache.invalidateQueries({ queryKey: ["feed"] }),
      ]),
  });
  const back = () => props.navigation.goBack();
  const swipe = Gesture.Pan()
    .hitSlop({ left: 0, width: 25 })
    .activeOffsetX(18)
    .failOffsetY([-20, 20])
    .runOnJS(true)
    .onEnd((e) => {
      if (e.translationX > width * 0.22 || e.velocityX > 550) back();
    });
  async function share() {
    if (!p) return;
    const message = p.title + "\n" + p.shareUrl;
    try {
      if (Platform.OS === "web") {
        if (navigator.share)
          await navigator.share({ title: p.title, url: p.shareUrl });
        else if (navigator.clipboard) {
          await navigator.clipboard.writeText(message);
          window.alert("已复制分享链接");
        } else window.prompt("复制分享链接", p.shareUrl);
      } else await Share.share({ title: p.title, message });
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      if (Platform.OS === "web") window.prompt("复制分享链接", p.shareUrl);
      else Alert.alert(businessError("SHARE"));
    }
  }
  async function compose(target?: Reply) {
    if (!p || !(await guard())) return;
    const sent = await comments.compose(target);
    if (sent && !target)
      setTimeout(() => {
        void list.current?.scrollToIndex({ index: 0, animated: true });
      }, 150);
  }
  const query = comments.roots;
  const isVideo = p?.video ?? post.video;
  const commentList = (
    <LegendList
      style={{ flex: 1 }}
      ref={list}
      testID="comments"
      onScroll={isVideo ? undefined : videos.onScroll}
      scrollEventThrottle={16}
      onLayout={isVideo ? undefined : videos.onLayout}
      data={p ? comments.rows : []}
      estimatedItemSize={86}
      keyExtractor={(x) => x.id}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        isVideo ? null : (
          <>
            <Review
              videos={videos}
              openRelated={(item) =>
                props.navigation.push("PostDetail", {
                  post: item,
                  transition: "slide",
                  origin: { width: 0, height: 0, x: 0, y: 0 },
                  sourceKey: "related:" + item.id,
                })
              }
              post={post}
              failed={detail.isError}
              p={p}
              mediaStyle={mediaStyle}
              sort={comments.sort}
              changeSort={comments.changeSort}
            />
            {detail.isError && (
              <Button label="重新加载文章" onPress={() => detail.refetch()} />
            )}
          </>
        )
      }
      renderItem={({ item }) => {
        if ("kind" in item)
          return (
            <View
              style={{
                paddingLeft: 48,
                flexDirection: "row",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              {item.loading || item.error || item.more ? (
                <Button
                  variant="text"
                  size="sm"
                  disabled={item.loading}
                  label={
                    item.loading
                      ? "加载中…"
                      : item.error
                        ? "重新加载回复"
                        : "展开更多回复"
                  }
                  onPress={item.load}
                />
              ) : null}
              {item.collapse && (
                <Button
                  variant="text"
                  size="sm"
                  label={"收起回复"}
                  onPress={item.collapse}
                />
              )}
            </View>
          );
        return (
          <CommentRow
            item={item}
            authorId={author.id}
            compose={() => compose(item)}
          />
        );
      }}
      onEndReached={() => {
        if (p && query.hasNextPage && !query.isFetching && !query.isError)
          void query.fetchNextPage();
      }}
      ListFooterComponent={
        !p ? null : query.isLoadingError || query.isFetchNextPageError ? (
          <Button
            label="重新加载评论"
            onPress={() =>
              query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch()
            }
          />
        ) : query.isLoading || query.isFetchingNextPage ? (
          <CommentSkeleton />
        ) : !comments.rows.length ? (
          <ListEnd label="还没有评论，来聊聊你的体验吧" />
        ) : !query.hasNextPage ? (
          <ListEnd label="暂无更多评论" />
        ) : null
      }
    />
  );
  React.useEffect(() => {
    if (
      isVideo &&
      (detail.isError || (p && !p.media.some((m) => m.kind === "video")))
    )
      revealPlayer();
  }, [detail.isError, p, isVideo, revealPlayer]);
  const transitionCover = (
    <Animated.View pointerEvents="none" style={cover}>
      <Animated.View
        renderToHardwareTextureAndroid
        style={[StyleSheet.absoluteFill, photo]}
      >
        {isVideo ? (
          <NetworkImage
            uri={post.cover.url}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Photo uri={post.cover.url} />
        )}
      </Animated.View>
      {isVideo && waitingForFrame && entered && focused && !fullscreen && (
        <BufferStatus />
      )}
    </Animated.View>
  );
  if (isVideo) {
    const clip = p?.media.find((m) => m.kind === "video");
    return (
      <VideoPager
        queue={props.queue}
        height={viewport}
        enabled={focused && entered && !fullscreen && !drawerVisible}
      >
        <View
          className="flex-1"
          onLayout={(e) => measureViewport(e.nativeEvent.layout.height)}
        >
          <Animated.View style={[{ flex: 1, backgroundColor: "black" }, sheet]}>
            <Animated.View style={[StyleSheet.absoluteFill, content]}>
              <PrepareVideo
                url={
                  clip?.url ??
                  (!p && !detail.isError ? post.preview?.videoUrl : undefined)
                }
              >
                {(playback) =>
                  entered && p && clip ? (
                    <VideoArticle
                      playback={playback}
                      available={viewport}
                      revealPlayer={revealPlayer}
                      post={p}
                      clip={clip}
                      focused={focused}
                      uid={uid}
                      fullscreen={fullscreen}
                      setFullscreen={setFullscreen}
                      visible={drawerVisible}
                      setVisible={setDrawerVisible}
                      share={share}
                      follow={async () => {
                        if (!follow.isPending && (await guard()))
                          follow.mutate();
                      }}
                      like={async () => {
                        if (await guard()) like.mutate(!p.viewer.liked);
                      }}
                      save={async () => {
                        if (!save.isPending && (await guard()))
                          save.mutate(!p.viewer.saved);
                      }}
                      sort={comments.sort}
                      changeSort={comments.changeSort}
                      compose={() => compose()}
                    >
                      {commentList}
                    </VideoArticle>
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      {detail.isError || (p && !clip) ? (
                        <Button
                          label="重新加载视频"
                          onPress={() => detail.refetch()}
                        />
                      ) : null}
                    </View>
                  )
                }
              </PrepareVideo>
            </Animated.View>
            {!drawerVisible && !fullscreen && (
              <Tap
                accessibilityLabel="返回"
                onPress={back}
                style={{
                  position: "absolute",
                  left: 12,
                  top: insets.top + 8,
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: "#261E1799",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ChevronLeft color="white" size={24} />
              </Tap>
            )}
          </Animated.View>
          {transitionCover}
        </View>
      </VideoPager>
    );
  }
  const compact = width < 360 || fontScale > 1.25;
  return (
    <GestureDetector gesture={swipe}>
      <View className="flex-1">
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: c.card }, sheet]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, content]}>
            <View
              className="flex-row items-center pr-1"
              style={{ height: header }}
            >
              <IconButton
                icon="back"
                size="sm"
                accessibilityLabel="返回"
                onPress={back}
              />
              <Tap
                className="flex-1 flex-row items-center gap-1"
                onPress={() =>
                  props.navigation.push("Person", { userId: author.id })
                }
              >
                <Portrait
                  uri={author.avatarUrl}
                  name={author.nickname}
                  size={29}
                />
                <View className="flex-1 pl-1">
                  <Label bold size={13} lines={1}>
                    {author.nickname}
                  </Label>
                  {author.badge === "官方" ? (
                    <OfficialBadge compact />
                  ) : (
                    <Label lines={1} muted size={11}>
                      {[author.cityName, author.badge]
                        .filter(Boolean)
                        .join(" · ")}
                    </Label>
                  )}
                </View>
              </Tap>
              {author.id !== uid && (
                <Button
                  size="sm"
                  variant={p?.viewer.isFollowing ? "secondary" : "primary"}
                  label={p?.viewer.isFollowing ? "已关注" : "关注"}
                  disabled={!p}
                  loading={follow.isPending}
                  onPress={async () => {
                    if (await guard()) follow.mutate();
                  }}
                />
              )}
              <IconButton
                icon="share"
                size="sm"
                accessibilityLabel="分享文章"
                onPress={share}
                disabled={!p}
              />
            </View>
            {commentList}
            <View
              className="flex-row items-center gap-2 px-3 pt-1"
              style={{
                borderTopWidth: 1,
                boxShadow: c.lift,
                borderColor: c.line,
                paddingBottom: insets.bottom + 5,
              }}
            >
              <Tap
                accessibilityLabel="写评论"
                disabled={!p?.viewer.canComment}
                onPress={() => compose()}
                className="flex-1 flex-row items-center rounded-full px-3 gap-1"
                style={{ backgroundColor: c.soft, minHeight: 44 }}
              >
                <Icon name="edit" size={16} color={c.sub} />
                <Label muted size={13} lines={1} style={{ flexShrink: 1 }}>
                  {compact ? "评论" : "说点什么…"}
                </Label>
              </Tap>
              <IconButton
                icon="heart"
                accessibilityLabel="点赞"
                selected={p?.viewer.liked ?? post.viewer.liked}
                disabled={!p}
                caption={String(p?.likeCount ?? post.likeCount)}
                onPress={async () => {
                  if (await guard()) like.mutate(!p?.viewer.liked);
                }}
              />
              <IconButton
                icon="star"
                accessibilityLabel="收藏"
                selected={p?.viewer.saved}
                disabled={!p}
                loading={save.isPending}
                caption={p ? String(p.saveCount) : undefined}
                onPress={async () => {
                  if (await guard()) save.mutate(!p?.viewer.saved);
                }}
              />
              <IconButton
                icon="message"
                disabled={!p}
                accessibilityLabel="查看评论"
                caption={p ? String(p.commentCount) : undefined}
                onPress={() =>
                  comments.rows.length
                    ? list.current?.scrollToIndex({
                        index: 0,
                        animated: true,
                      })
                    : compose()
                }
              />
            </View>
          </Animated.View>
        </Animated.View>
        {transitionCover}
      </View>
    </GestureDetector>
  );
}
