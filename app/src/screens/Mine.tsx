import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import {
  Settings,
  CircleUserRound,
  MessagesSquare,
  Star,
  Clock3,
  Footprints,
  ChevronRight,
} from "lucide-react-native";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { NetworkImage } from "../components/NetworkImage";
import { useHistory } from "../history";
import type {
  AuthSession,
  Activity,
  Person,
} from "@yellow-trip/contract/schemas";
import { guard, useAuthStore } from "../auth/store";
import { useTripNav } from "../navigation";
import { useUI } from "../hooks/useUI";

import { useBodyPaint } from "../monitoring/Page";
import { Label, Tap, Portrait, Button } from "../components";
import { useActivity, Placeholder } from "./Profile";
import { Empty, End, ReviewRow, Tile } from "./Showcase";

const sections = {
  posts: "动态",
  likes: "点赞",
  comments: "评论",
};
type Section = keyof typeof sections;

type MineProps = { session: AuthSession; onMessages: () => void };
type Row = "profile" | Section | Activity[];
const stickyTabs = [1];

function rowType(row: Row) {
  if (typeof row === "string") return row === "profile" ? "profile" : "tabs";
  return row[0].comment ? "comment" : "tiles";
}

function sameRow(a: Row, b: Row) {
  return (
    a === b ||
    (Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1])
  );
}

export function Mine({ session, onMessages }: MineProps) {
  const { c, dark, fontScale } = useUI();
  const list = React.useRef<LegendListRef>(null);
  const [height, setHeight] = useState(0);
  const [profileHeight, setProfileHeight] = useState(0);
  const [tab, select] = useState<Section>("posts");
  const uid = session.userId;
  const posts = useActivity(uid, "posts");
  const other = useActivity(
    uid,
    tab === "comments" ? "comments" : "likes",
    tab === "likes" || tab === "comments",
  );
  const activity = tab === "posts" ? posts : other;
  const person = posts.data?.pages[0];

  useBodyPaint("Mine", activity.dataUpdatedAt);
  const background = dark ? c.page : "#F7F8FA";
  const rows = React.useMemo(() => {
    const result: Row[] = ["profile", tab];
    let pair: Activity[] | undefined;
    for (const page of activity.data?.pages ?? []) {
      for (const item of page.items) {
        if (tab !== "comments" && pair?.length === 1) pair.push(item);
        else {
          pair = [item];
          result.push(pair);
        }
      }
    }
    return result;
  }, [tab, activity.data]);

  function changeTab(next: Section) {
    if (tab === next) return;
    const current = list.current;
    const state = current?.getState();
    if (state && state.scroll > state.positionAtIndex(1)) {
      void current?.scrollToOffset({
        offset: state.positionAtIndex(1),
        animated: false,
      });
    }
    select(next);
  }

  return (
    <LegendList
      ref={list}
      style={{ flex: 1, backgroundColor: background }}
      data={rows}
      stickyHeaderIndices={stickyTabs}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      onItemSizeChanged={({ index, size }) => {
        if (index === 0) setProfileHeight(size);
      }}
      // Keep the tabs reachable even with empty or short activity lists.
      contentContainerStyle={{ minHeight: height + profileHeight }}
      maintainVisibleContentPosition={false}
      showsVerticalScrollIndicator={false}
      keyExtractor={(row) =>
        typeof row === "string"
          ? row === "profile"
            ? row
            : "tabs"
          : tab + ":" + (row[0].comment?.id ?? row[0].post.id)
      }
      estimatedItemSize={tab === "comments" ? 146 : 252}
      getItemType={rowType}
      itemsAreEqual={sameRow}
      extraData={person}
      renderItem={({ item }) =>
        item === "profile" ? (
          <Overview
            session={session}
            onMessages={onMessages}
            person={person}
            select={select}
          />
        ) : typeof item === "string" ? (
          <View
            className="flex-row"
            style={{
              paddingHorizontal: 12,
              paddingTop: 12,
              backgroundColor: background,
              gap: fontScale > 1.3 ? 12 : 22,
              flexWrap: "wrap",
            }}
          >
            {(Object.keys(sections) as Section[]).map((key) => (
              <Tap
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: key === tab }}
                onPress={() => changeTab(key)}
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
        ) : item[0].comment ? (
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
      ListFooterComponent={
        rows.length > 2 ? (
          <End query={activity} />
        ) : activity.isPending ? (
          <Placeholder comments={tab === "comments"} />
        ) : activity.isError ? (
          <View className="items-center p-6">
            <Button label="重新加载" onPress={() => void activity.refetch()} />
          </View>
        ) : (
          <Empty
            text={
              {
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
          activity.hasNextPage &&
          !activity.isFetching &&
          !activity.isFetchNextPageError
        )
          void activity.fetchNextPage();
      }}
    />
  );
}

function MinePromotion({ children }: { children: React.ReactNode }) {
  const nav = useTripNav();
  const { data, isError } = useQuery({
    queryKey: ["mine-ad"],
    queryFn: ({ signal }) => api.mineAd(signal),
    staleTime: 60000,
    retry: false,
  });
  const ad = data?.ad;
  const [shown, setShown] = useState<string>();
  const ready = !isError && ad?.enabled && shown === ad.mediaUrl;
  return (
    <Tap
      accessibilityLabel={ready ? "广告，进入店铺" : "查看足迹"}
      onPress={() =>
        ready
          ? nav.push("Shop", { shopId: ad.shopId })
          : nav.push("StoreFavorites", { history: true })
      }
      style={{
        marginHorizontal: 10,
        borderRadius: 13,
        overflow: "hidden",
        minHeight: 108,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          opacity: ready ? 0 : 1,
          padding: 18,
          minHeight: 108,
          justifyContent: "center",
        }}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {children}
      </View>
      {!isError && ad?.enabled && (
        <NetworkImage
          uri={ad.mediaUrl}
          style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}
          onDisplay={() => setShown(ad.mediaUrl)}
          onError={() => setShown(undefined)}
        />
      )}
      {ready && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            right: 8,
            bottom: 8,
            borderRadius: 4,
            paddingHorizontal: 5,
            paddingVertical: 1,
            backgroundColor: "#0009",
          }}
        >
          <Label size={10} color="white">
            广告
          </Label>
        </View>
      )}
    </Tap>
  );
}

const Overview = React.memo(function Overview({
  session,
  onMessages,
  person,
  select,
}: MineProps & {
  person?: Person;
  select: (tab: Section) => void;
}) {
  const { c, dark } = useUI(),
    nav = useTripNav();
  const uid = session.userId;
  const visits = useHistory(uid);
  const history = () => nav.push("StoreFavorites", { history: true });
  async function openProfile() {
    if (await guard()) {
      const userId = useAuthStore.getState().session?.userId;
      if (userId) nav.push("Person", { userId });
    }
  }
  const shortcuts = [
    { name: "个人主页", Icon: CircleUserRound, open: openProfile },
    {
      name: "收藏",
      Icon: Star,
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
    { name: "最近浏览", Icon: Clock3, open: history },
  ];
  const background = dark ? c.page : "#F7F8FA";
  return (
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
        style={{ paddingLeft: 16, paddingRight: 6, paddingVertical: 13 }}
      >
        <Tap accessibilityLabel="查看个人主页" onPress={openProfile}>
          <Portrait
            uri={person?.author.avatarUrl ?? null}
            name={session.nickname}
            size={44}
          />
        </Tap>
        <View style={{ flex: 1, gap: 2 }}>
          <Tap className="flex-row items-center gap-1" onPress={openProfile}>
            <Label size={17} bold lines={1} style={{ flexShrink: 1 }}>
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
          <Settings color={c.ink} size={21} strokeWidth={1.8} />
        </Tap>
      </View>
      <MinePromotion>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="travel" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={dark ? "#492E28" : "#FFF7EE"} />
                <Stop offset="100%" stopColor={dark ? "#36241C" : "#FFE1CB"} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#travel)" />
          </Svg>
        </View>
        <View
          style={{
            position: "absolute",
            right: 56,
            bottom: -28,
            transform: [{ rotate: "30deg" }],
          }}
        >
          <Footprints size={126} color="#FC783517" strokeWidth={1.4} />
        </View>
        <View className="flex-row items-center gap-2">
          <View className="flex-1 gap-1">
            <Label bold size={23} color={dark ? "#FFA877" : "#DF5925"}>
              我的旅行足迹
            </Label>
            <Label size={13} lines={1} color={dark ? "#FFCBAC" : "#A7502B"}>
              {visits.length
                ? "上次浏览 · " + visits[0].name
                : "回顾最近看过的商户、商品和内容"}
            </Label>
          </View>
          <View
            style={{
              backgroundColor: "#F86D36",
              borderRadius: 20,
              paddingHorizontal: 12,
              paddingVertical: 7,
            }}
          >
            <Label color="white" size={13} bold>
              查看足迹
            </Label>
          </View>
        </View>
      </MinePromotion>
      <View
        className="flex-row"
        style={{
          marginHorizontal: 10,
          marginVertical: 8,
          backgroundColor: c.card,
          borderRadius: 12,
          paddingVertical: 13,
        }}
      >
        {[
          {
            name: "浏览足迹",
            value: visits.length,
            detail: "本机记录",
            open: history,
          },
          {
            name: "评论中心",
            value: person?.comments ?? "—",
            detail: "累计评论",
            open: () => select("comments"),
          },
        ].map(({ name, value, detail, open }, i) => (
          <Tap
            key={name}
            onPress={open}
            style={{
              flex: 1,
              gap: 5,
              paddingHorizontal: 15,
              borderLeftWidth: i ? StyleSheet.hairlineWidth : 0,
              borderColor: c.line,
            }}
          >
            <View className="flex-row items-center gap-1">
              <Label bold>{name}</Label>
              <ChevronRight size={14} color={c.sub} />
            </View>
            <View className="flex-row items-center gap-2">
              <Label bold size={17}>
                {value}
              </Label>
              <Label muted size={12}>
                {detail}
              </Label>
            </View>
          </Tap>
        ))}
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
    </View>
  );
});
