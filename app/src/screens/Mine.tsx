import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import {
  Settings,
  CircleUserRound,
  MessagesSquare,
  Store,
  ChevronRight,
} from "lucide-react-native";
import { LegendList } from "@legendapp/list/react-native";
import { useQuery } from "@tanstack/react-query";
import type { AuthSession, Activity } from "@yellow-trip/contract/schemas";
import { guard, useAuthStore } from "../auth/store";
import { useTripNav } from "../navigation";
import { useUI } from "../hooks/useUI";
import { api, regionLocale } from "../api/client";
import { useBodyPaint } from "../monitoring/Page";
import { Label, Tap, Portrait, Button } from "../components";
import { useActivity, Placeholder } from "./Profile";
import { Empty, End, ReviewRow, Tile } from "./Showcase";

const sections = {
  saved: "收藏",
  posts: "动态",
  likes: "点赞",
  comments: "评论",
};
type Section = keyof typeof sections;

export function Mine({
  session,
  onMessages,
}: {
  session: AuthSession;
  onMessages: () => void;
}) {
  const { c, dark, fontScale } = useUI(),
    nav = useTripNav();
  const [tab, select] = useState<Section>("saved");
  const uid = session.userId;
  const posts = useActivity(uid, "posts");
  const other = useActivity(
    uid,
    tab === "comments" ? "comments" : "likes",
    tab === "likes" || tab === "comments",
  );
  const activity = tab === "posts" ? posts : other;
  const person = posts.data?.pages[0];
  const saved = useQuery({
    queryKey: ["saved", uid, regionLocale],
    queryFn: api.saved,
    enabled: tab === "saved",
  });
  const query = tab === "saved" ? saved : activity;
  useBodyPaint("Mine", query.dataUpdatedAt);
  const rows = React.useMemo(() => {
    const items: Activity[] =
      tab === "saved"
        ? (saved.data?.items.map((post) => ({ post })) ?? [])
        : (activity.data?.pages.flatMap((page) => page.items) ?? []);
    const result: Activity[][] = [];
    const step = tab === "comments" ? 1 : 2;
    for (let i = 0; i < items.length; i += step)
      result.push(items.slice(i, i + step));
    return result;
  }, [tab, saved.data, activity.data]);
  async function openProfile() {
    if (await guard()) {
      const userId = useAuthStore.getState().session?.userId;
      if (userId) nav.push("Person", { userId });
    }
  }
  const shortcuts = [
    { name: "个人主页", Icon: CircleUserRound, open: openProfile },
    {
      name: "收藏商家与商品",
      Icon: Store,
      open: async () => {
        if (await guard()) nav.push("StoreFavorites");
      },
    },
    {
      name: "消息中心",
      Icon: MessagesSquare,
      open: async () => {
        if (await guard()) onMessages();
      },
    },
  ];
  const background = dark ? c.page : "#F7F8FA";
  return (
    <LegendList
      style={{ flex: 1, backgroundColor: background }}
      data={rows}
      maintainVisibleContentPosition={false}
      showsVerticalScrollIndicator={false}
      keyExtractor={(row) => tab + ":" + (row[0].comment?.id ?? row[0].post.id)}
      estimatedItemSize={tab === "comments" ? 146 : 252}
      ListHeaderComponent={
        <View>
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { height: 176 }]}
          >
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="mineSky" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={dark ? "#1C2939" : "#EAF4FF"} />
                  <Stop offset="100%" stopColor={background} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#mineSky)" />
            </Svg>
          </View>
          <View
            className="flex-row items-center gap-3"
            style={{ paddingLeft: 16, paddingRight: 6, paddingVertical: 20 }}
          >
            <Tap accessibilityLabel="查看个人主页" onPress={openProfile}>
              <Portrait
                uri={person?.author.avatarUrl ?? null}
                name={session.nickname}
                size={50}
              />
            </Tap>
            <View style={{ flex: 1, gap: 2 }}>
              <Tap
                className="flex-row items-center gap-1"
                onPress={openProfile}
              >
                <Label size={19} bold lines={1} style={{ flexShrink: 1 }}>
                  {session.nickname}
                </Label>
                <ChevronRight size={15} color={c.sub} />
              </Tap>
              <View className="flex-row flex-wrap" style={{ columnGap: 12 }}>
                {(["fans", "following", "likes"] as const).map((key, i) => {
                  const value = (
                    <Label size={12}>
                      {["粉丝", "关注", "获赞"][i]} {person?.[key] ?? "—"}
                    </Label>
                  );
                  return key === "likes" ? (
                    <View key={key}>{value}</View>
                  ) : (
                    <Tap
                      hitSlop={4}
                      key={key}
                      onPress={() =>
                        nav.push("Connections", { userId: uid, tab: key })
                      }
                    >
                      {value}
                    </Tap>
                  );
                })}
              </View>
            </View>
            <Tap
              accessibilityLabel="设置"
              onPress={() => nav.push("Settings")}
              style={{ padding: 11, alignSelf: "flex-start" }}
            >
              <Settings color={c.ink} size={23} strokeWidth={1.8} />
            </Tap>
          </View>
          <View
            className="flex-row items-center"
            style={{
              marginHorizontal: 10,
              borderRadius: 14,
              backgroundColor: c.card,
              paddingVertical: 4,
            }}
          >
            {shortcuts.map(({ Icon, name, open }) => (
              <Tap
                key={name}
                className="items-center gap-2"
                style={{ flex: 1, paddingVertical: 13 }}
                onPress={open}
              >
                <Icon size={26} color={c.ink} strokeWidth={1.65} />
                <Label size={13} style={{ textAlign: "center" }}>
                  {name}
                </Label>
              </Tap>
            ))}
          </View>
          <View
            className="flex-row"
            style={{
              paddingHorizontal: 12,
              marginTop: 12,
              gap: fontScale > 1.3 ? 12 : 22,
              flexWrap: "wrap",
            }}
          >
            {(Object.keys(sections) as Section[]).map((key) => (
              <Tap
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: key === tab }}
                onPress={() => select(key)}
                style={{ paddingVertical: 9, alignItems: "center", gap: 5 }}
              >
                <Label size={15} bold={key === tab} muted={key !== tab}>
                  {sections[key]}
                </Label>
                <View
                  style={{
                    width: 21,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: key === tab ? "#FF703D" : "transparent",
                  }}
                />
              </Tap>
            ))}
          </View>
        </View>
      }
      renderItem={({ item }) =>
        item[0].comment ? (
          <ReviewRow item={item[0]} />
        ) : (
          <View style={{ flexDirection: "row", paddingHorizontal: 2 }}>
            {item.map(({ post }) => (
              <Tile key={post.id} post={post} location />
            ))}
            {item.length === 1 && <View style={{ flex: 1, margin: 4 }} />}
          </View>
        )
      }
      ListEmptyComponent={
        query.isPending ? (
          <Placeholder comments={tab === "comments"} />
        ) : query.isError ? (
          <View className="items-center p-6">
            <Button label="重新加载" onPress={() => void query.refetch()} />
          </View>
        ) : (
          <Empty
            text={
              {
                saved: "收藏的文章会显示在这里",
                posts: "暂无动态",
                likes: "还没有点赞的动态",
                comments: "还没有评论",
              }[tab]
            }
          />
        )
      }
      onEndReached={() => {
        if (
          tab !== "saved" &&
          activity.hasNextPage &&
          !activity.isFetching &&
          !activity.isFetchNextPageError
        )
          void activity.fetchNextPage();
      }}
      ListFooterComponent={tab === "saved" ? null : <End query={activity} />}
    />
  );
}
