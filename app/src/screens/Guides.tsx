import { PullFrame, usePullRefresh } from "../components/PullRefresh";
import { RowSkeleton } from "../components/Skeleton";
import React, { useState } from "react";
import { FlatList, Keyboard, ScrollView, View } from "react-native";
import { ChevronRight, Flag, MapPin } from "lucide-react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { GuideEntry } from "@yellow-trip/contract/schemas";
import { api, regionLocale } from "../api/client";
import { useAuthStore } from "../auth/store";
import { useOpenPost, useTripNav } from "../navigation";
import { useUI } from "../hooks/useUI";
import { Label, Tap } from "../components";
import { useBodyPaint } from "../monitoring/Page";
import { Choice, DiscoverySearch, gutter } from "../components/Discovery";
import { LargeCard } from "./LargeCard";

function GuideCard({ entry }: { entry: GuideEntry }) {
  const { post, merchant } = entry,
    open = useOpenPost(),
    nav = useTripNav(),
    { c } = useUI();
  return (
    <LargeCard
      id={merchant.id}
      title={post.title}
      tag={post.topics?.[0] ?? "团游"}
      cover={post.cover.url}
      rating={merchant.rating}
      onPress={() => open(post, "guide-" + post.id)}
      address={merchant.address}
      merchantLink={
        <Tap
          accessibilityLabel={"进入团游商家 " + merchant.name}
          onPress={() => nav.push("Shop", { shopId: merchant.id })}
          className="flex-row items-center"
          style={{ gap: 7, minHeight: 44 }}
        >
          <View
            className="items-center justify-center"
            style={{
              width: 24,
              height: 24,
              backgroundColor: c.soft,
              borderRadius: 12,
            }}
          >
            <Flag size={14} color={c.ink} />
          </View>
          <Label size={14} color={c.ink} lines={1} style={{ flexShrink: 1 }}>
            {merchant.name}
          </Label>
          <ChevronRight size={15} color={c.sub} />
        </Tap>
      }
    />
  );
}

export function Guides({ regionId }: { regionId?: string }) {
  const { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const [input, type] = useState(""),
    [query, setQuery] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const feed = useInfiniteQuery({
    queryKey: ["guides", regionId, regionLocale, query, uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api.guides(regionId, query || undefined, pageParam, signal),
    getNextPageParam: (p) => p.nextCursor,
    staleTime: 30000,
  });
  const motion = usePullRefresh(feed, JSON.stringify([regionId, query]));
  useBodyPaint("Guides", feed.dataUpdatedAt);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const topics = query
    ? choices
    : Array.from(
        new Set(items.flatMap(({ post }) => post.topics?.slice(0, 1) ?? [])),
      ).filter((t) => t.length > 0 && t.length < 80);
  const search = () => {
    setChoices(topics);
    setQuery(input.trim());
    Keyboard.dismiss();
  };
  const clear = () => {
    type("");
    setQuery("");
    Keyboard.dismiss();
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          minHeight: 48,
        }}
      >
        <Label size={21} bold>
          团游
        </Label>
      </View>
      <View
        style={{
          marginHorizontal: gutter,
          marginTop: 12,
          marginBottom: topics.length ? 9 : 16,
          flexDirection: "row",
        }}
      >
        <DiscoverySearch
          accessibilityLabel="搜索路线或团游商家"
          value={input}
          onChangeText={type}
          submit={search}
          placeholder="搜索路线或团游商家"
          clear={input || query ? clear : undefined}
        />
      </View>
      {!!topics.length && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, flexShrink: 0, marginBottom: 10 }}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: 8 }}
        >
          <Choice title="全部" active={!query} select={clear} />
          {topics.map((t) => (
            <Choice
              key={t}
              title={t}
              active={query === "#" + t}
              select={() => {
                Keyboard.dismiss();
                type("");
                setChoices(topics);
                setQuery("#" + t);
              }}
            />
          ))}
        </ScrollView>
      )}
      <PullFrame motion={motion}>
        <FlatList
          {...motion.list}
          key={query}
          data={items}
          keyExtractor={(item) => item.post.id}
          renderItem={({ item }) => <GuideCard entry={item} />}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => {
            if (feed.hasNextPage && !feed.isFetching && !feed.isError)
              void feed.fetchNextPage();
          }}

          ListFooterComponent={
            feed.isError ? (
              <Tap
                style={{ padding: 22, alignItems: "center" }}
                onPress={() =>
                  void (feed.isFetchNextPageError
                    ? feed.fetchNextPage()
                    : feed.refetch())
                }
              >
                <Label color={c.gold}>加载失败，点击重试</Label>
              </Tap>
            ) : feed.isPending || feed.isFetchingNextPage ? (
              <RowSkeleton kind="guide" rows={feed.isPending ? 3 : 1} />
            ) : !items.length ? (
              <View style={{ alignItems: "center", padding: 32, gap: 12 }}>
                <MapPin color={c.sub} size={26} />
                <Label muted>
                  {query ? "没有匹配的团游文章" : "当前地区暂无团游文章"}
                </Label>
                {!!query && (
                  <Tap onPress={clear}>
                    <Label color={c.gold}>清空搜索</Label>
                  </Tap>
                )}
              </View>
            ) : null
          }
        />
      </PullFrame>
    </View>
  );
}
