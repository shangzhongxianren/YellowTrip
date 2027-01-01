import { PullFrame, usePullRefresh } from "../components/PullRefresh";
import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { AccentIcon } from "../components/AccountUI";
import {
  Settings,
  CircleUserRound,
  MessagesSquare,
  Star,
  PencilLine,
  Footprints,
} from "lucide-react-native";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { ShopBanner } from "../components/ShopBanner";
import { useHistory } from "../history";
import type {
  AuthSession,
  Activity,
  Person,
} from "@yellow-trip/contract/schemas";
import { guard, useAuthStore } from "../auth/store";
import { useTripNav } from "../navigation";
import { useUI, yellow } from "../hooks/useUI";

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
  const { c, fontScale } = useUI();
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

  const motion = usePullRefresh(activity, tab);
  useBodyPaint("Mine", activity.dataUpdatedAt);
  // Sticky rows cache their render output, including the tab bar background.
  const extraData = React.useMemo(() => ({ person, palette: c }), [person, c]);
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
    <PullFrame motion={motion}>
      <LegendList
        {...motion.list}
        ref={list}
        style={{ flex: 1, backgroundColor: c.feed }}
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
        extraData={extraData}
        renderItem={({ item }) =>
          item === "profile" ? (
            <Overview
              session={session}
              onMessages={onMessages}
              person={person}
              select={changeTab}
            />
          ) : typeof item === "string" ? (
            <View
              className="flex-row"
              style={{
                paddingHorizontal: 18,
                paddingTop: 6,
                backgroundColor: c.card,
                gap: fontScale > 1.3 ? 12 : 24,
                flexWrap: "wrap",
              }}
            >
              {(Object.keys(sections) as Section[]).map((key) => (
                <Tap
                  key={key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: key === tab }}
                  onPress={() => changeTab(key)}
                  style={{
                    minHeight: 48,
                    minWidth: 44,
                    paddingTop: 8,
                    paddingBottom: 4,
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <Label
                    size={key === tab ? 18 : 16}
                    bold={key === tab}
                    color={key === tab ? c.ink : c.sub}
                  >
                    {sections[key]}
                  </Label>
                  <View
                    style={{
                      width: 24,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: key === tab ? yellow : "transparent",
                    }}
                  />
                </Tap>
              ))}
            </View>
          ) : item[0].comment ? (
            <ReviewRow item={item[0]} />
          ) : (
            <View style={{ flexDirection: "row", paddingHorizontal: 12 }}>
              {item.map(({ post }) => (
                <Tile key={post.id} post={post} location />
              ))}
              {item.length === 1 && <View style={{ flex: 1, margin: 6 }} />}
            </View>
          )
        }
        ListFooterComponent={
          rows.length > 2 ? (
            <End query={activity} compact={tab === "comments"} />
          ) : activity.isPending ? (
            <Placeholder comments={tab === "comments"} />
          ) : activity.isError ? (
            <View className="items-center p-6">
              <Button
                label="重新加载"
                onPress={() => void activity.refetch()}
              />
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
    </PullFrame>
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
  const { c } = useUI(),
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
    { name: "足迹", Icon: Footprints, open: history },
  ];
  return (
    <View style={{ backgroundColor: c.card, paddingTop: 12 }}>
      <View
        className="flex-row items-center"
        style={{ paddingHorizontal: 18, gap: 14 }}
      >
        <Tap accessibilityLabel="查看个人主页" onPress={openProfile}>
          <Portrait
            uri={person?.author.avatarUrl ?? null}
            name={session.nickname}
            size={64}
          />
        </Tap>
        <View style={{ flex: 1 }}>
          <Tap onPress={openProfile} hitSlop={4}>
            <Label variant="headline" lines={1}>
              {person?.author.nickname ?? session.nickname}
            </Label>
          </Tap>
          <Tap
            accessibilityLabel="编辑资料"
            onPress={() => nav.push("Settings", { section: "profile" })}
            className="flex-row items-center"
            hitSlop={5}
            style={{ gap: 5, minHeight: 33, alignSelf: "flex-start" }}
          >
            <PencilLine size={14} color={c.sub} />
            <Label size={13} muted>
              编辑资料
            </Label>
          </Tap>
        </View>
        <Tap
          accessibilityLabel="设置"
          onPress={() => nav.push("Settings")}
          className="items-center justify-center"
          style={{
            height: 44,
            width: 44,
            borderRadius: 15,
            backgroundColor: c.soft,
          }}
        >
          <Settings size={22} color={c.ink} strokeWidth={1.75} />
        </Tap>
      </View>
      <View
        className="flex-row"
        style={{ marginHorizontal: 12, paddingVertical: 18 }}
      >
        {(["fans", "following", "likes", "comments"] as const).map((key, i) => {
          const content = (
            <>
              <Label
                bold
                size={19}
                lines={1}
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {person?.[key] ?? "—"}
              </Label>
              <Label size={13} muted>
                {["粉丝", "关注", "获赞", "评论"][i]}
              </Label>
            </>
          );
          const style = { flex: 1, alignItems: "center" as const, gap: 3 };
          return key === "likes" ? (
            <View key={key} style={style}>
              {content}
            </View>
          ) : (
            <Tap
              key={key}
              accessibilityLabel={["粉丝", "关注", "获赞", "评论中心"][i]}
              style={style}
              onPress={() =>
                key === "comments"
                  ? select("comments")
                  : nav.push("Connections", { userId: uid, tab: key })
              }
            >
              {content}
            </Tap>
          );
        })}
      </View>
      <View
        className="flex-row"
        style={{
          marginHorizontal: 12,
          paddingTop: 12,
          paddingBottom: 18,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderColor: c.line,
        }}
      >
        {shortcuts.map(({ name, Icon, open }) => (
          <Tap
            key={name}
            onPress={open}
            accessibilityLabel={name === "足迹" ? "最近浏览" : name}
            className="items-center"
            style={{ flex: 1, gap: 5 }}
          >
            <AccentIcon icon={Icon} />
            <Label size={13}>
              {name}
              {name === "足迹" && visits.length ? " · " + visits.length : ""}
            </Label>
          </Tap>
        ))}
      </View>
      <ShopBanner slot="mine" />
    </View>
  );
});
