import React, { useState, useEffect } from "react";
import { View, Alert, Linking } from "react-native";
import { requestNotificationAccess, useNotificationAccess } from "../usePush";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ThumbsUp,
  MessageSquare,
  UserPlus,
  BrushCleaning,
} from "lucide-react-native";
import {
  useInfiniteQuery,
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { LegendList } from "@legendapp/list/react-native";
import { useIsFocused } from "@react-navigation/native";
import type { InboxCategory } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { useUI } from "../hooks/useUI";
import type { StackScreenProps } from "@react-navigation/stack";
import { useAuthStore } from "../auth/store";
import { useTripNav, type Routes } from "../navigation";
import { Tap, Label, Avatar } from "../components";
import { Skeleton } from "../components/Skeleton";
import { useBodyPaint } from "../monitoring/Page";
import { Badge, Threads, messageTime } from "./Chat";

const groups = [
  {
    key: "likes",
    name: "收到的赞",
    Icon: ThumbsUp,
    color: "#F68B1A",
    bg: "#FFF0DD",
  },
  {
    key: "comments",
    name: "评论和 @",
    Icon: MessageSquare,
    color: "#FF6179",
    bg: "#FFE8EB",
  },
  {
    key: "fans",
    name: "新增粉丝",
    Icon: UserPlus,
    color: "#398FF3",
    bg: "#E1F1FF",
  },
] as const;

function EnableNotifications() {
  const { dark } = useUI();
  const [dismiss, setDismiss] = useState(false);
  const { data: granted, refetch } = useNotificationAccess(!dismiss);
  const enable = useMutation({
    mutationFn: async () => {
      const n = await import("expo-notifications");
      const permission = await n.getPermissionsAsync();
      if (permission.granted) return;
      if (permission.canAskAgain) await requestNotificationAccess(n);
      else await Linking.openSettings();
    },
    onSettled: () => void refetch(),
    onError: () =>
      Alert.alert("无法开启通知", "请在系统设置中允许本应用发送通知。"),
  });
  if (dismiss || granted !== false) return null;
  const action = dark ? "#A4D7FF" : "#426589";
  return (
    <View
      style={{
        backgroundColor: dark ? "#42351B" : "#FFEDBF",
        minHeight: 40,
        flexDirection: "row",
        borderRadius: 10,
        alignItems: "center",
        marginHorizontal: 12,
        marginTop: 6,
        paddingLeft: 12,
      }}
    >
      <Tap
        accessibilityLabel="去开启系统通知"
        disabled={enable.isPending}
        onPress={() => enable.mutate()}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 9,
          gap: 4,
        }}
      >
        <Label
          color={dark ? "#FFDA99" : "#956022"}
          size={13}
          style={{ flexShrink: 1 }}
        >
          开启系统通知，不错过评论和私信
        </Label>
        <View className="flex-row items-center">
          <Label color={action} size={13}>
            去开启
          </Label>
          <ChevronRight size={14} color={action} />
        </View>
      </Tap>
      <Tap
        accessibilityLabel="关闭通知提示"
        onPress={() => setDismiss(true)}
        style={{ padding: 12 }}
      >
        <X color={dark ? "#FFDA99" : "#B07833"} size={16} />
      </Tap>
    </View>
  );
}

export function MessageGroup({
  navigation,
  route,
}: StackScreenProps<Routes, "MessageGroup">) {
  const uid = useAuthStore((s) => s.session?.userId);
  const focused = useIsFocused();
  useEffect(() => {
    if (!uid && focused && navigation.canGoBack()) navigation.goBack();
  }, [uid, focused, navigation]);
  return uid ? <Inbox key={uid} uid={uid} group={route.params.group} /> : null;
}

export function Inbox({ uid, group }: { uid: string; group?: InboxCategory }) {
  const { c } = useUI(),
    nav = useTripNav(),
    cache = useQueryClient(),
    focused = useIsFocused();
  const counts = useQuery({ queryKey: ["unread", uid], queryFn: api.unread });
  const messages = useInfiniteQuery({
    queryKey: ["messages", uid, group],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.messages(group, pageParam),
    getNextPageParam: (p) => p.nextCursor,
    enabled: !!group && focused,
    refetchInterval: 30000,
  });
  const read = useMutation({
    mutationFn: (arg: { group?: InboxCategory; messageId?: string }) =>
      api.read(arg.group, arg.messageId),
    onSuccess: async (result) => {
      cache.setQueryData(["unread", uid], result);
      await cache.invalidateQueries({ queryKey: ["messages", uid] });
    },
    onError: () => Alert.alert("标记已读失败，请重试"),
  });
  useBodyPaint(
    group ? "MessageGroup" : "Messages",
    group ? messages.dataUpdatedAt : counts.dataUpdatedAt,
  );
  const unread = group ? counts.data?.[group] : counts.data?.unreadCount;
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <View
        style={{
          height: 52,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
        }}
      >
        {group && (
          <Tap
            accessibilityLabel="返回消息"
            onPress={() => nav.goBack()}
            style={{ position: "absolute", left: 6, padding: 10 }}
          >
            <ChevronLeft color={c.ink} size={22} />
          </Tap>
        )}
        <Label bold size={19}>
          {groups.find((g) => g.key === group)?.name ?? "消息"}
        </Label>
        <Tap
          accessibilityLabel={group ? "本类全部已读" : "互动全部已读"}
          disabled={!unread || read.isPending}
          onPress={() => read.mutate({ group })}
          style={{ position: "absolute", right: 8, padding: 12 }}
        >
          <BrushCleaning color={c.sub} size={19} />
        </Tap>
      </View>
      {!group ? (
        <Threads
          header={
            <>
              <EnableNotifications />
              <View
                style={{
                  flexDirection: "row",
                  paddingVertical: 20,
                  paddingHorizontal: 10,
                }}
              >
                {groups.map(({ key, name, Icon, color, bg }) => (
                  <Tap
                    key={key}
                    onPress={() => nav.navigate("MessageGroup", { group: key })}
                    style={{ flex: 1, alignItems: "center", gap: 9 }}
                  >
                    <View
                      style={{
                        alignItems: "center",
                        justifyContent: "center",
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        backgroundColor: bg,
                      }}
                    >
                      <Icon
                        size={24}
                        strokeWidth={1.6}
                        color={color}
                        fill={color}
                      />
                      <View
                        style={{ position: "absolute", right: -9, top: -3 }}
                      >
                        <Badge count={counts.data?.[key] ?? 0} />
                      </View>
                    </View>
                    <Label bold>{name}</Label>
                  </Tap>
                ))}
              </View>
            </>
          }
        />
      ) : (
        <LegendList
          key={group}
          style={{ flex: 1 }}
          data={messages.data?.pages.flatMap((p) => p.items) ?? []}
          estimatedItemSize={74}
          keyExtractor={(m) => m.id}
          onEndReached={() => {
            if (messages.hasNextPage && !messages.isFetching)
              void messages.fetchNextPage();
          }}
          ListEmptyComponent={
            messages.isPending ? (
              <View style={{ padding: 18, gap: 16 }}>
                {[0, 1, 2].map((i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: "row",
                      gap: 12,
                      alignItems: "center",
                    }}
                  >
                    <Skeleton
                      style={{ width: 42, height: 42, borderRadius: 21 }}
                    />
                    <Skeleton style={{ width: "58%", height: 14 }} />
                  </View>
                ))}
              </View>
            ) : messages.isError ? (
              <Tap onPress={() => void messages.refetch()}>
                <Label muted>加载失败，点击重试</Label>
              </Tap>
            ) : (
              <Label muted style={{ textAlign: "center", padding: 36 }}>
                暂无消息
              </Label>
            )
          }
          renderItem={({ item }) => (
            <Tap
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 16,
              }}
              onPress={async () => {
                if (item.unread) read.mutate({ group, messageId: item.id });
                if (!item.postId)
                  return nav.push("Person", { userId: item.author.id });
                try {
                  const post = await api.detail(item.postId);
                  if (nav.isFocused())
                    nav.push("PostDetail", {
                      post,
                      openComments: group === "comments",
                      origin: { x: 0, y: 0, width: 0, height: 0 },
                      sourceKey: "message:" + item.id,
                    });
                } catch {
                  Alert.alert("暂时无法打开文章");
                }
              }}
            >
              <Avatar size={44} uri={item.author.avatarUrl} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Label bold size={16} lines={1} style={{ flex: 1 }}>
                    {item.author.nickname}
                  </Label>
                  {item.created && (
                    <Label muted size={12}>
                      {messageTime(item.created)}
                    </Label>
                  )}
                </View>
                <Label muted lines={2}>
                  {item.text}
                </Label>
              </View>
              {item.unread && (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: "#FF4657",
                  }}
                />
              )}
            </Tap>
          )}
        />
      )}
    </View>
  );
}
