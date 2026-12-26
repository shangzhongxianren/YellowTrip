import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import { AtSign, X } from "lucide-react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useAuthStore } from "../auth/store";
import { api } from "../api/client";
import { useUI } from "../hooks/useUI";
import { Tap, Label, Portrait } from "./index";
export type Mention = { id: string; nickname: string };
export function MentionPicker({
  value,
  change,
  open: controlled,
  toggle,
}: {
  value: Mention[];
  change: (v: Mention[]) => void;
  open?: boolean;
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={{
            alignItems: "center",
            gap: 8,
            paddingVertical: 6,
          }}
        >
          {people.map((p) => {
            const selected = value.some((v) => v.id === p.id);
            return (
              <Tap
                key={p.id}
                accessibilityLabel={"提到" + p.nickname}
                disabled={!selected && value.length >= 10}
                style={{ width: 60, alignItems: "center", gap: 4 }}
                onPress={() => {
                  change(
                    selected
                      ? value.filter((v) => v.id !== p.id)
                      : [...value, { id: p.id, nickname: p.nickname }],
                  );
                  show(false);
                }}
              >
                <Portrait uri={p.avatarUrl} name={p.nickname} size={40} />
                <Label size={11} lines={1} color={selected ? c.gold : c.ink}>
                  {p.nickname}
                </Label>
              </Tap>
            );
          })}
          {q.isError ? (
            <Tap
              onPress={() =>
                q.isFetchNextPageError ? q.fetchNextPage() : q.refetch()
              }
            >
              <Label>加载失败，重试</Label>
            </Tap>
          ) : q.isFetching ? (
            <Label muted>加载中…</Label>
          ) : !people.length ? (
            <Label muted>还没有关注的人</Label>
          ) : q.hasNextPage ? (
            <Tap onPress={() => q.fetchNextPage()}>
              <Label muted>更多</Label>
            </Tap>
          ) : null}
        </ScrollView>
      )}
      <View className="flex-row items-center">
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
      </View>
    </View>
  );
}
