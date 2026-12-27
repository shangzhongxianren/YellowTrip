import React, { useState, useRef, useEffect } from "react";
import { AppState, View, Alert } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageCircle, ChevronRight, Store } from "lucide-react-native";
import {
  StackActions,
  type NavigationContainerRef,
} from "@react-navigation/native";
import { useAuthStore } from "./auth/store";
import { inboxOptions, persistChat } from "./queries/chat";
import { api } from "./api/client";
import { nextNotice, type Snapshot, type Notice } from "./api/inbox";
import { Label, Tap, Avatar } from "./components";
import { useUI } from "./hooks/useUI";
import type { Routes } from "./navigation";

type Props = { nav: NavigationContainerRef<Routes> };
export function ForegroundMessages({ nav }: Props) {
  const uid = useAuthStore((s) => s.session?.userId);
  return uid ? <Monitor nav={nav} key={uid} uid={uid} /> : null;
}
function Monitor({ nav, uid }: Props & { uid: string }) {
  const { top } = useSafeAreaInsets(),
    { c } = useUI();
  const cache = useQueryClient();
  const [notice, show] = useState<Notice>();
  const prev = useRef<Snapshot>({});
  const since = useRef(Date.now());
  const { data: counts } = useQuery({
    queryKey: ["unread", uid],
    queryFn: api.unread,
    refetchInterval: 15000,
  });
  const { data: rooms } = useQuery(inboxOptions(uid));
  useEffect(() => {
    if (rooms) persistChat(uid, undefined, rooms);
  }, [rooms, uid]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      show(undefined);
      if (state === "active") since.current = Date.now();
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const snapshot = { rooms: rooms?.threads, counts };
    const current = nav.getCurrentRoute();
    const next = nextNotice(
      prev.current,
      snapshot,
      current?.name === "Chat" ? current.params.id : undefined,
      since.current,
    );
    prev.current = snapshot;
    if (AppState.currentState === "active" && next) show(next);
  }, [nav, counts, rooms]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => show(undefined), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice) return null;
  const Icon = notice.chat ? Store : MessageCircle;
  async function open(item: Notice) {
    show(undefined);
    if (item.chat) {
      const current = nav.getCurrentRoute();
      if (current?.name !== "Chat" || current.params.id !== item.chat)
        nav.dispatch(StackActions.push("Chat", { id: item.chat }));
    } else if (item.post) {
      try {
        const post = await api.detail(item.post);
        if (useAuthStore.getState().session?.userId !== uid) return;
        void api
          .read("comments", item.key)
          .then(() =>
            Promise.all(
              ["unread", "messages"].map((key) =>
                cache.invalidateQueries({ queryKey: [key, uid] }),
              ),
            ),
          )
          .catch(() => undefined);
        if (useAuthStore.getState().session?.userId === uid)
          nav.dispatch(
            StackActions.push("PostDetail", {
              post,
              openComments: true,
              sourceKey: "message:" + item.key,
              origin: { x: 0, y: 0, width: 0, height: 0 },
            }),
          );
      } catch {
        Alert.alert("暂时无法打开文章");
      }
    }
  }
  return (
    <Animated.View
      entering={FadeInUp.duration(230)}
      exiting={FadeOutUp.duration(180)}
      style={{
        position: "absolute",
        top: top + 6,
        left: 12,
        right: 12,
        zIndex: 1000,
        backgroundColor: c.card,
        elevation: 9,
        shadowColor: "#101420",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
        borderRadius: 18,
      }}
    >
      <Tap
        onPress={() => void open(notice)}
        style={{
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
          padding: 13,
        }}
      >
        {notice.cover ? (
          <Avatar uri={notice.cover} size={42} />
        ) : (
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: notice.chat ? "#FFF1C4" : "#FFE8EB",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon size={21} color={notice.chat ? "#9B6800" : "#F4526D"} />
          </View>
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <Label bold lines={1} size={15}>
            {notice.title}
          </Label>
          <Label muted lines={1}>
            {notice.text}
          </Label>
        </View>
        <ChevronRight color={c.sub} size={17} />
      </Tap>
    </Animated.View>
  );
}
