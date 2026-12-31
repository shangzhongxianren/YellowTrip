import { CommentMedia, MentionText } from "../../../components/CommentMedia";
import { updateComment, type Threads } from "../hooks/commentCache";
import { guard, useAuthStore } from "../../../auth/store";
import React from "react";
import { Alert, Platform, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { postKey } from "../../../queries/useReaction";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { useTripNav } from "../../../navigation";
import { Tap, Avatar, Label, IconButton } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import type { Reply } from "@yellow-trip/contract/schemas";
export function CommentRow({
  item,
  authorId,
  compose,
}: {
  item: Reply;
  authorId: string;
  compose: () => void;
}) {
  const nav = useTripNav();
  const cache = useQueryClient(),
    { c } = useUI();
  const mine = useAuthStore((s) => s.session?.userId === item.author.id);
  const remove = useMutation({
    mutationFn: (comment: Reply) =>
      comment.rootId
        ? api.deleteComment(comment.id)
        : api.deleteThread(comment.id),
    onSuccess: async (_, comment) => {
      const id = comment.postId;
      if (!comment.rootId) {
        await cache.cancelQueries({ queryKey: ["comments", id] });
        cache.setQueriesData<Threads>(
          { queryKey: ["comments", id] },
          (data) =>
            data && {
              ...data,
              pages: data.pages.map((page) => ({
                ...page,
                items: page.items.filter((row) => row.id !== comment.id),
              })),
            },
        );
        cache.removeQueries({ queryKey: ["replies", id, comment.id] });
      }
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["comments", id] }),
        comment.rootId &&
          cache.invalidateQueries({
            queryKey: ["replies", id, comment.rootId],
          }),
        cache.invalidateQueries({ queryKey: postKey(id) }),
        cache.invalidateQueries({ queryKey: ["person"] }),
        cache.invalidateQueries({ queryKey: ["shop"] }),
      ]);
    },
    onError: () => {
      const message = "删除失败，请稍后重试";
      if (Platform.OS === "web") window.alert(message);
      else Alert.alert(message);
    },
  });
  const kind = item.rootId ? "回复" : "评论";
  function confirmDelete() {
    const title = "删除这条" + kind + "？";
    const message = item.rootId
      ? "仅删除这条回复，删除后无法恢复。"
      : "这条评论及下方所有回复（包括他人的回复）都会被删除，且无法恢复。";
    const submit = () => {
      if (useAuthStore.getState().session?.userId === item.author.id)
        remove.mutate(item);
    };
    if (Platform.OS === "web") {
      if (window.confirm(title + "\\n" + message)) submit();
    } else
      Alert.alert(
        title,
        message,
        [
          { text: "取消", style: "cancel" },
          {
            text: item.rootId ? "删除" : "删除整楼",
            style: "destructive",
            onPress: submit,
          },
        ],
        { cancelable: true },
      );
  }
  const like = useMutation({
    mutationFn: ({ active }: { active: boolean; uid: string }) =>
      api.likeComment(item.id, active),
    onSuccess: ({ active, count }, { uid }) =>
      updateComment(cache, uid, item.postId, item.rootId, item.id, (old) => ({
        ...old,
        likeCount: count,
        viewer: { ...old.viewer, liked: active },
      })),
  });
  const liked = like.isPending ? like.variables.active : item.viewer.liked;
  const count = Math.max(
    0,
    item.likeCount + Number(liked) - Number(item.viewer.liked),
  );
  return (
    <View
      className="flex-row"
      style={{
        paddingLeft: item.rootId ? 54 : 18,
        paddingRight: 12,
        gap: 6,
        paddingBottom: 8,
        borderTopWidth: item.rootId ? 0 : 1,
        borderColor: c.line,
      }}
    >
      <Tap
        onPress={() => nav.push("Person", { userId: item.author.id })}
        style={{ paddingTop: item.rootId ? 14 : 12 }}
      >
        <Avatar uri={item.author.avatarUrl} size={item.rootId ? 22 : 30} />
      </Tap>
      <View className="flex-1">
        <View
          className="flex-row items-center"
          style={{ gap: 4, marginBottom: -10 }}
        >
          <Label size={13} bold muted lines={1} style={{ flexShrink: 1 }}>
            {item.author.nickname}
          </Label>
          {item.author.id === authorId && (
            <View className="rounded-full bg-brand px-1">
              <Label color="#34270F" size={11}>
                作者
              </Label>
            </View>
          )}
          <View className="flex-1" />
          {mine && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel={"删除" + kind}
              disabled={remove.isPending || like.isPending}
              onPress={confirmDelete}
              style={{
                width: 40,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Trash2 size={16} strokeWidth={1.7} color={c.sub} />
            </Tap>
          )}
          <IconButton
            icon="heart"
            size="sm"
            selected={liked}
            caption={String(count)}
            accessibilityLabel={"点赞评论" + item.id}
            disabled={like.isPending || remove.isPending}
            onPress={async () => {
              if (!(await guard())) return;
              const uid = useAuthStore.getState().session?.userId;
              if (uid) like.mutate({ active: !item.viewer.liked, uid });
            }}
          />
        </View>
        <Label size={item.rootId ? 15 : 16} style={{ paddingRight: 4 }}>
          {item.replyTo && item.replyTo.commentId !== item.rootId
            ? "回复 " + item.replyTo.nickname + "："
            : ""}
          {item.images?.length && item.content === "[图片]" ? (
            ""
          ) : (
            <MentionText item={item} />
          )}
        </Label>
        <CommentMedia item={item} reply={!!item.rootId} />
        <View
          className="flex-row items-center"
          style={{ minHeight: 28, gap: 10 }}
        >
          <Label muted size={12}>
            {item.createdAt.slice(5, 10)}
          </Label>
          {item.viewer.canReply && (
            <Tap
              accessibilityLabel="回复"
              onPress={compose}
              hitSlop={{ top: 6, bottom: 6 }}
              style={{ minHeight: 28, minWidth: 44, justifyContent: "center" }}
            >
              <Label size={12} bold>
                回复
              </Label>
            </Tap>
          )}
        </View>
      </View>
    </View>
  );
}
