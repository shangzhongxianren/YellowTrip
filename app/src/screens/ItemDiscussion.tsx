import React, { useState, useRef } from "react";
import { View, TextInput, Alert, Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import type { Copy } from "@yellow-trip/contract/schemas";
import { guard } from "../auth/store";
import { api } from "../api/client";
import { useUI } from "../hooks/useUI";
import { Label, Avatar, Tap, yellow } from "../components";
import { Skeleton } from "../components/Skeleton";

export function ItemDiscussion({
  shopId,
  itemId,
  sectionId,
  header,
  blocks = [],
  renderBlock,
}: {
  shopId: string;
  itemId: string;
  sectionId?: string;
  header: React.ReactElement;
  blocks?: Copy["blocks"];
  renderBlock?: (b: Copy["blocks"][number], i: number) => React.ReactNode;
}) {
  const { c } = useUI(),
    { bottom } = useSafeAreaInsets(),
    { height } = useReanimatedKeyboardAnimation();
  const keyboard = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottom, -height.value),
  }));
  const [draft, setDraft] = useState("");
  const list = useRef<LegendListRef>(null);
  const q = useInfiniteQuery({
    queryKey: ["item-comments", shopId, sectionId, itemId],
    queryFn: ({ pageParam }) =>
      api.itemComments(shopId, itemId, sectionId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (p) => p.nextCursor,
  });
  const send = useMutation({
    mutationFn: (content: string) =>
      api.addItemComment(shopId, itemId, sectionId, content),
    onSuccess: async () => {
      setDraft("");
      Keyboard.dismiss();
      await q.refetch();
      void list.current?.scrollToIndex({
        index: blocks.length,
        animated: true,
      });
    },
    onError: () => Alert.alert("评论发送失败", "请稍后重试"),
  });
  const comments = q.data?.pages.flatMap((p) => p.items) ?? [];
  const rows = [
    ...blocks.map((block, index) => ({
      kind: "block" as const,
      block,
      id: "block-" + index,
    })),
    { kind: "title" as const, id: "title" },
    ...comments.map((comment) => ({
      kind: "comment" as const,
      id: comment.id,
      comment,
    })),
  ];
  return (
    <Animated.View style={[{ flex: 1, backgroundColor: c.card }, keyboard]}>
      <LegendList
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        ref={list}
        data={rows}
        keyExtractor={(row) => row.id}
        estimatedItemSize={98}
        ListHeaderComponent={header}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching && !q.isFetchNextPageError)
            void q.fetchNextPage();
        }}
        renderItem={({ item, index }) => {
          if (item.kind === "block")
            return (
              <View style={{ paddingTop: index === 0 ? 12 : 0 }}>
                {renderBlock?.(item.block, index)}
              </View>
            );
          if (item.kind === "title")
            return (
              <View
                style={{ padding: 18, borderTopWidth: 8, borderColor: c.soft }}
              >
                <Label bold size={17}>
                  评论
                </Label>
              </View>
            );
          const m = item.comment;
          return (
            <View className="flex-row gap-3 px-4 pb-5">
              <Avatar uri={m.author.avatarUrl} size={34} />
              <View className="flex-1 gap-1">
                <Label bold size={13}>
                  {m.author.nickname}
                </Label>
                <Label style={{ lineHeight: 22 }}>{m.content}</Label>
                <Label muted size={11}>
                  {new Date(m.createdAt).toLocaleDateString()}
                </Label>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          q.isError ? (
            <Tap
              className="p-5 items-center"
              onPress={() =>
                void (q.isFetchNextPageError ? q.fetchNextPage() : q.refetch())
              }
            >
              <Label muted>评论加载失败，点击重试</Label>
            </Tap>
          ) : q.isPending || q.isFetchingNextPage ? (
            <Skeleton immediate style={{ height: 52, marginHorizontal: 18 }} />
          ) : !comments.length ? (
            <View className="p-6 items-center">
              <Label muted>暂无评论，来聊聊吧</Label>
            </View>
          ) : null
        }
      />
      <View
        className="flex-row items-center gap-3 px-4 py-2"
        style={{ borderTopWidth: 1, borderColor: c.line }}
      >
        <TextInput
          accessibilityLabel="写评论"
          placeholder="写下你的评论…"
          placeholderTextColor={c.sub}
          value={draft}
          editable={!send.isPending}
          onChangeText={setDraft}
          maxLength={1000}
          multiline
          style={{
            flex: 1,
            minHeight: 42,
            maxHeight: 106,
            paddingHorizontal: 14,
            paddingVertical: 10,
            color: c.ink,
            backgroundColor: c.soft,
            borderRadius: 20,
          }}
        />
        <Tap
          disabled={!draft.trim() || send.isPending}
          onPress={async () => {
            if (await guard()) send.mutate(draft.trim());
          }}
          style={{
            backgroundColor: yellow,
            paddingHorizontal: 16,
            paddingVertical: 11,
            borderRadius: 22,
          }}
        >
          <Label bold color="#291C0C">
            {send.isPending ? "发送中" : "发送"}
          </Label>
        </Tap>
      </View>
    </Animated.View>
  );
}
