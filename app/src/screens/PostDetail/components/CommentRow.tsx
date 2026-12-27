import { CommentMedia } from "../../../components/CommentMedia";
import { updateComment } from "../hooks/commentCache";
import { guard, useAuthStore } from "../../../auth/store";
import React from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { useTripNav } from "../../../navigation";
import { Tap, Avatar, Label, IconButton, Button } from "../../../components";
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
      className="flex-row gap-2 pr-4 pt-1"
      style={{
        paddingLeft: item.rootId ? 56 : 16,
        borderTopWidth: item.rootId ? 0 : 1,
        borderColor: c.line,
      }}
    >
      <Tap
        onPress={() => nav.push("Person", { userId: item.author.id })}
        className="pt-2"
      >
        <Avatar uri={item.author.avatarUrl} size={item.rootId ? 25 : 34} />
      </Tap>
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Label bold muted lines={1} style={{ flexShrink: 1 }}>
            {item.author.nickname}
          </Label>
          {item.author.id === authorId && (
            <View className="rounded bg-brand px-1">
              <Label color="#17191d" size={11}>
                作者
              </Label>
            </View>
          )}
          <View className="flex-1" />
          <IconButton
            icon="heart"
            size="sm"
            selected={liked}
            caption={String(count)}
            accessibilityLabel={"点赞评论" + item.id}
            disabled={like.isPending}
            onPress={async () => {
              if (!(await guard())) return;
              const uid = useAuthStore.getState().session?.userId;
              if (uid) like.mutate({ active: !item.viewer.liked, uid });
            }}
          />
        </View>
        <Label size={15}>
          {item.replyTo && item.replyTo.commentId !== item.rootId
            ? "回复 " + item.replyTo.nickname + "："
            : ""}
          {item.images?.length && item.content === "[图片]" ? "" : item.content}
        </Label>
        <CommentMedia item={item} reply={!!item.rootId} />
        <View className="flex-row items-center flex-wrap">
          <Label muted size={12}>
            {item.createdAt.slice(5, 10)}
          </Label>
          {item.viewer.canReply && (
            <Button label="回复" size="sm" variant="text" onPress={compose} />
          )}
        </View>
      </View>
    </View>
  );
}
