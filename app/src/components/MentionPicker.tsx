import React, { useState } from "react";
import { FlatList, View, ScrollView } from "react-native";
import { AtSign, X } from "lucide-react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useAuthStore } from "../auth/store";
import { api } from "../api/client";
import { useUI } from "../hooks/useUI";
import { Tap, Label, Portrait } from "./index";
import { Skeleton } from "./Skeleton";

const avatarSize = 40;
function MentionSkeleton({ count }: { count: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 16 }}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={{ alignItems: "center", gap: 4 }}>
          <Skeleton
            immediate
            style={{
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
            }}
          />
          <View style={{ height: 16, justifyContent: "center" }}>
            <Skeleton
              immediate
              style={{ height: 9, width: index % 2 ? 34 : 26 }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export type Mention = { id: string; nickname: string };
export function MentionPicker({
  value,
  change,
  open: controlled,
  toggle,
  leading,
  trailing,
}: {
  value: Mention[];
  change: (v: Mention[]) => void;
  open?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  toggle?: (v: boolean) => void;
}) {
  const { c } = useUI(),
    uid = useAuthStore((s) => s.session?.userId),
    [shown, set] = useState(false);
  const open = controlled ?? shown,
    show = toggle ?? set;
  const q = useInfiniteQuery({
    queryKey: ["connections", uid, "following", "mention"],
    enabled: open && !!uid,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.connections(uid!, "following", pageParam),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
  const people = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View>
      {open && (
        <FlatList
          testID="mention-people"
          horizontal
          style={{ flexGrow: 0 }}
          data={people}
          keyExtractor={(p) => p.id}
          onEndReachedThreshold={0.35}
          onEndReached={() => {
            if (q.hasNextPage && !q.isFetching && !q.isFetchNextPageError)
              void q.fetchNextPage({ cancelRefetch: false });
          }}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={{
            alignItems: "center",
            gap: 16,
            paddingVertical: 6,
          }}
          renderItem={({ item: p }) => {
            const selected = value.some((v) => v.id === p.id);
            return (
              <Tap
                accessibilityLabel={"提到" + p.nickname}
                disabled={!selected && value.length >= 10}
                style={{ width: avatarSize, alignItems: "center", gap: 4 }}
                onPress={() => {
                  change(
                    selected
                      ? value.filter((v) => v.id !== p.id)
                      : [...value, { id: p.id, nickname: p.nickname }],
                  );
                  show(false);
                }}
              >
                <Portrait
                  uri={p.avatarUrl}
                  name={p.nickname}
                  size={avatarSize}
                />
                <Label
                  size={11}
                  style={{ maxWidth: avatarSize }}
                  lines={1}
                  color={selected ? c.gold : c.ink}
                >
                  {p.nickname}
                </Label>
              </Tap>
            );
          }}
          ListEmptyComponent={
            q.isLoading ? (
              <MentionSkeleton count={8} />
            ) : q.isError ? null : (
              <Label muted>还没有关注的人</Label>
            )
          }
          ListFooterComponent={
            q.isFetchingNextPage ? (
              <MentionSkeleton count={2} />
            ) : q.isLoadingError || q.isFetchNextPageError ? (
              <Tap
                onPress={() =>
                  q.isFetchNextPageError ? q.fetchNextPage() : q.refetch()
                }
              >
                <Label>加载失败，重试</Label>
              </Tap>
            ) : null
          }
        />
      )}
      <View className="flex-row items-center gap-1">
        {leading}
        <Tap
          accessibilityLabel="提到关注的人"
          onPress={() => show(!open)}
          className="flex-row items-center gap-1"
          style={{ minHeight: 40, paddingHorizontal: 8 }}
        >
          <AtSign size={21} color={open ? c.gold : c.ink} />
          {!toggle && (
            <Label muted size={13}>
              关注的人
            </Label>
          )}
        </Tap>
        <ScrollView
          style={{ flex: 1 }}
          horizontal
          keyboardShouldPersistTaps="always"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6 }}
        >
          {value.map((v) => (
            <Tap
              key={v.id}
              accessibilityLabel={"移除提及" + v.nickname}
              className="flex-row items-center gap-1 rounded-full px-2 py-1"
              style={{ backgroundColor: c.soft, maxWidth: 152 }}
              onPress={() => change(value.filter((x) => x.id !== v.id))}
            >
              <Label
                lines={1}
                size={13}
                color={c.gold}
                style={{ flexShrink: 1 }}
              >
                @{v.nickname}
              </Label>
              <X size={12} color={c.sub} />
            </Tap>
          ))}
        </ScrollView>
        {trailing}
      </View>
    </View>
  );
}
