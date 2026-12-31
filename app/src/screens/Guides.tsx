import React, { useState } from "react";
import { FlatList, Keyboard, TextInput, View } from "react-native";
import { ChevronRight, Flag, MapPin, Search, X } from "lucide-react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { GuideEntry } from "@yellow-trip/contract/schemas";
import { api, regionLocale } from "../api/client";
import { useAuthStore } from "../auth/store";
import { useOpenPost, useTripNav } from "../navigation";
import { useUI } from "../hooks/useUI";
import { Label, Tap, Spinner } from "../components";
import { useBodyPaint } from "../monitoring/Page";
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
      tag={post.topics?.[0] ?? "导游"}
      cover={post.cover.url}
      rating={merchant.rating}
      onPress={() => open(post, "guide-" + post.id)}
      address={merchant.address}
      merchantLink={
        <Tap
          accessibilityLabel={"进入导游商家 " + merchant.name}
          onPress={() => nav.push("Shop", { shopId: merchant.id })}
          className="flex-row items-center"
          style={{ gap: 5, paddingVertical: 3 }}
        >
          <Flag size={14} color={c.gold} />
          <Label
            size={14}
            bold
            color={c.gold}
            lines={1}
            style={{ flexShrink: 1 }}
          >
            {merchant.name}
          </Label>
          <ChevronRight size={15} color={c.gold} />
        </Tap>
      }
    />
  );
}

export function Guides({ regionId }: { regionId?: string }) {
  const { c, size } = useUI(),
    uid = useAuthStore((s) => s.session?.userId);
  const [input, type] = useState(""),
    [query, setQuery] = useState("");
  const feed = useInfiniteQuery({
    queryKey: ["guides", regionId, regionLocale, query, uid],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api.guides(regionId, query || undefined, pageParam, signal),
    getNextPageParam: (p) => p.nextCursor,
    staleTime: 30000,
  });
  useBodyPaint("Guides", feed.dataUpdatedAt);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const search = () => {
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
          minHeight: 46,
        }}
      >
        <Label size={18} bold>
          导游
        </Label>
      </View>
      <View
        className="flex-row items-center"
        style={{
          marginHorizontal: 16,
          marginTop: 6,
          marginBottom: 14,
          backgroundColor: c.soft,
          minHeight: 50,
          borderRadius: 26,
          paddingHorizontal: 15,
          gap: 9,
        }}
      >
        <Tap onPress={search} accessibilityLabel="搜索导游" hitSlop={9}>
          <Search size={19} color={c.sub} />
        </Tap>
        <TextInput
          accessibilityLabel="搜索路线或导游商家"
          value={input}
          onChangeText={type}
          onSubmitEditing={search}
          placeholder="搜索路线或导游商家"
          placeholderTextColor={c.sub}
          maxLength={80}
          returnKeyType="search"
          style={{
            flex: 1,
            minWidth: 0,
            padding: 0,
            color: c.ink,
            fontSize: size(15),
          }}
        />
        {!!(input || query) && (
          <Tap onPress={clear} accessibilityLabel="清除搜索" hitSlop={9}>
            <X size={18} color={c.sub} />
          </Tap>
        )}
      </View>
      <FlatList
        key={query}
        data={items}
        keyExtractor={(item) => item.post.id}
        renderItem={({ item }) => <GuideCard entry={item} />}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetching && !feed.isError)
            void feed.fetchNextPage();
        }}
        onRefresh={() => void feed.refetch()}
        refreshing={feed.isRefetching}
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
            <Spinner />
          ) : !items.length ? (
            <View style={{ alignItems: "center", padding: 32, gap: 12 }}>
              <MapPin color={c.sub} size={26} />
              <Label muted>
                {query ? "没有匹配的导游文章" : "当前地区暂无导游文章"}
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
    </View>
  );
}
