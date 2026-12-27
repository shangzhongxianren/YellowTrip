import { Threads, useThreads } from "../../Chat";
import { useBodyPaint } from "../../../monitoring/Page";
import { useTripNav } from "../../../navigation";
import { guard, useAuthStore, logout } from "../../../auth/store";
import React from "react";
import { Alert, View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTrip, type Theme } from "../../../store";
import PostCard from "./PostCard";
import {
  Avatar,
  Button,
  Icon,
  Label,
  Tap,
  red,
  yellow,
} from "../../../components";
import { unreadTotal } from "../../../api/inbox";
import { api } from "../../../api/client";
import { useUI } from "../../../hooks/useUI";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const tabs = ["首页", "消息", "我的"] as const;
export function BottomTabs({
  active,
  onChange,
}: {
  active: number;
  onChange: (v: number) => void;
}) {
  const { c, width, fontScale } = useUI(),
    insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
  const { data } = useQuery({
    queryKey: ["unread", session?.userId],
    queryFn: api.unread,
    enabled: !!session,
    refetchInterval: 60000,
  });
  const threads = useThreads(15000);
  const count = session
    ? unreadTotal(data?.unreadCount ?? 0, threads.data?.threads)
    : 0;
  const h = 36 + Math.ceil(18 * fontScale);
  return (
    <View
      style={{
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderColor: c.line,
        height: h + insets.bottom + 1,
        paddingBottom: insets.bottom,
      }}
    >
      <LegendList
        horizontal
        scrollEnabled={false}
        data={tabs.slice()}
        estimatedItemSize={width / 3}
        keyExtractor={(x) => x}
        extraData={{ active, count }}
        renderItem={({ item, index: i }) => (
          <Tap
            accessibilityState={{ selected: i === active }}
            onPress={() => onChange(i)}
            className="items-center justify-center"
            style={{ width: width / 3, height: h }}
          >
            <View>
              <Icon
                name={(["home", "message", "user"] as const)[i]}
                size={23}
                color={i === active ? c.ink : c.sub}
                fill={i === active ? yellow : "none"}
              />
              {i === 1 && count > 0 && (
                <View
                  className="absolute rounded-full px-1 items-center"
                  style={{
                    backgroundColor: red,
                    minWidth: 17,
                    top: -5,
                    left: 16,
                  }}
                >
                  <Label size={11} color="white" bold>
                    {count > 99 ? "99+" : count}
                  </Label>
                </View>
              )}
            </View>
            <Label bold={i === active} muted={i !== active} size={12}>
              {item}
            </Label>
          </Tap>
        )}
      />
    </View>
  );
}
export function Secondary({ tab }: { tab: number }) {
  const nav = useTripNav();
  const { theme, setTheme } = useTrip(),
    cache = useQueryClient();
  const session = useAuthStore((s) => s.session);
  const { data } = useQuery({
    queryKey: ["unread", session?.userId],
    queryFn: api.unread,
    enabled: !!session,
  });
  const [reading, setReading] = React.useState(false);
  const option = (mode: Theme, label: string) => (
    <Button
      size="sm"
      label={label}
      onPress={() => setTheme(mode)}
      variant={theme === mode ? "primary" : "secondary"}
    />
  );
  const saved = useQuery({
    queryKey: ["saved"],
    queryFn: api.saved,
    enabled: !!session && tab === 2,
  });
  const messages = useQuery({
    queryKey: ["messages", session?.userId],
    queryFn: api.messages,
    refetchInterval: 30000,
    enabled: !!session && tab === 1,
  });
  useBodyPaint(
    tab === 1 ? "Messages" : "Mine",
    tab === 1 ? messages.dataUpdatedAt : saved.dataUpdatedAt,
  );
  if (tab === 1)
    return (
      <LegendList
        style={{ flex: 1 }}
        keyExtractor={(m) => m.id}
        data={session ? (messages.data?.items ?? []) : []}
        estimatedItemSize={70}
        ListHeaderComponent={
          <>
            {session && <Threads />}
            <View className="p-4 flex-row justify-between items-center">
              <Label size={22} bold>
                互动消息
              </Label>
              {data?.unreadCount ? (
                <Button
                  label="全部已读"
                  loading={reading}
                  variant="secondary"
                  onPress={async () => {
                    setReading(true);
                    try {
                      cache.setQueryData(
                        ["unread", session?.userId],
                        await api.read(),
                      );
                      await messages.refetch();
                    } finally {
                      setReading(false);
                    }
                  }}
                />
              ) : (
                <Label muted>没有未读消息</Label>
              )}
            </View>
          </>
        }
        renderItem={({ item }) => (
          <Tap
            disabled={!item.postId}
            onPress={async () => {
              if (!item.postId) return;
              try {
                const post = await api.detail(item.postId);
                if (nav.isFocused())
                  nav.push("PostDetail", {
                    post,
                    sourceKey: "message:" + item.id,
                    origin: { width: 0, height: 0, x: 0, y: 0 },
                  });
              } catch {
                Alert.alert("暂时无法打开文章");
              }
            }}
            className="flex-row items-center p-4 gap-2"
          >
            <Avatar uri={item.author.avatarUrl} size={34} />
            <Label style={{ flex: 1 }}>
              {item.author.nickname} {item.text}
            </Label>
            {item.unread && (
              <View className="bg-red-500 w-2 h-2 rounded-full" />
            )}
          </Tap>
        )}
      />
    );
  return (
    <LegendList
      style={{ flex: 1 }}
      keyExtractor={(p) => p.id}
      data={session ? (saved.data?.items ?? []) : []}
      estimatedItemSize={430}
      ListHeaderComponent={
        <View className="p-5 gap-4">
          <Label size={22} bold>
            我的
          </Label>
          {session ? (
            <View className="flex-row items-center justify-between">
              <Tap
                onPress={() => nav.push("Person", { userId: session.userId })}
              >
                <Label bold>{session.nickname} ›</Label>
                <Label muted size={12}>
                  查看个人主页
                </Label>
              </Tap>
              <Button
                label="退出登录"
                variant="secondary"
                onPress={() => {
                  logout();
                  cache.removeQueries({
                    predicate: (q) =>
                      [
                        "chat-image",
                        "chat",
                        "chats",
                        "unread",
                        "messages",
                        "saved",
                      ].includes(String(q.queryKey[0])),
                  });
                  void cache.resetQueries();
                }}
              />
            </View>
          ) : (
            <Button label="登录 / 注册" onPress={() => void guard()} />
          )}
          <Label muted>外观</Label>
          <View className="flex-row flex-wrap gap-2">
            {option("system", "跟随系统")}
            {option("light", "浅色")}
            {option("dark", "深色")}
          </View>
          <Tap
            onPress={async () => {
              if (await guard()) nav.push("StoreFavorites");
            }}
            className="flex-row justify-between items-center py-3"
          >
            <Label bold size={16}>
              收藏的商家与商品
            </Label>
            <Label muted>查看 ›</Label>
          </Tap>
          <Tap onPress={() => void guard()}>
            <Label size={18} bold>
              收藏的文章
            </Label>
          </Tap>
        </View>
      }
      ListEmptyComponent={
        <Label muted style={{ textAlign: "center" }}>
          收藏的文章会显示在这里
        </Label>
      }
      renderItem={({ item }) => (
        <View className="px-4 pb-3">
          <PostCard post={item} single />
        </View>
      )}
    />
  );
}
