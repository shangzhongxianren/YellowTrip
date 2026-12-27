import React, { useEffect, useRef, useState } from "react";
import { View, TextInput, AppState, Keyboard, Alert } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { ChatPhoto, PickPhoto } from "./ChatPhoto";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { useIsFocused } from "@react-navigation/native";
import type { StackScreenProps } from "@react-navigation/stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { ChevronLeft, ChevronRight, Store, X, Send } from "lucide-react-native";
import type * as S from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { useAuthStore } from "../auth/store";
import { useUI } from "../hooks/useUI";
import { Tap, Label, yellow, Photo, red } from "../components";
import { Skeleton } from "../components/Skeleton";
import { productOptions, useOpenProduct } from "../queries/store";
import { useTripNav, type Routes } from "../navigation";

export function useThreads(interval: number) {
  const cache = useQueryClient();
  const uid = useAuthStore((s) => s.session?.userId);
  return useQuery({
    queryKey: ["chats", uid],
    queryFn: () => api.chats(),
    enabled: !!uid,
    refetchInterval: () =>
      cache.getQueryData(["chat-live"]) ? 30000 : interval,
    retry: 1,
  });
}
export function messageTime(value: string) {
  const date = new Date(value),
    today = new Date();
  if (date.toDateString() === today.toDateString())
    return [date.getHours(), date.getMinutes()]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  today.setDate(today.getDate() - 1);
  return date.toDateString() === today.toDateString()
    ? "昨天"
    : date.getMonth() + 1 + "/" + date.getDate();
}
export function Badge({ count }: { count: number }) {
  return count > 0 ? (
    <View
      style={{
        borderRadius: 12,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: red,
      }}
    >
      <Label size={11} color="white" bold>
        {count > 99 ? "99+" : count}
      </Label>
    </View>
  ) : null;
}
export function Threads({ header }: { header: React.ReactElement }) {
  const nav = useTripNav(),
    { c } = useUI(),
    q = useThreads(4000);
  return (
    <LegendList
      style={{ flex: 1, backgroundColor: c.card }}
      ListHeaderComponent={header}
      data={q.data?.threads ?? []}
      estimatedItemSize={72}
      keyExtractor={(t) => t.id}
      ListEmptyComponent={
        q.isPending ? (
          <View style={{ padding: 16, gap: 16 }}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
              >
                <Skeleton style={{ width: 46, height: 46, borderRadius: 23 }} />
                <View style={{ flex: 1, gap: 7 }}>
                  <Skeleton style={{ width: "40%", height: 14 }} />
                  <Skeleton style={{ width: "80%", height: 11 }} />
                </View>
              </View>
            ))}
          </View>
        ) : q.isError ? (
          <Tap onPress={() => void q.refetch()}>
            <Label>会话加载失败，点击重试</Label>
          </Tap>
        ) : (
          <Label muted style={{ textAlign: "center", padding: 30 }}>
            暂无商家会话
          </Label>
        )
      }
      renderItem={({ item: t }) => (
        <Tap
          key={t.id}
          onPress={() => nav.push("Chat", { id: t.id })}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 13,
            gap: 13,
          }}
        >
          <View>
            <View
              style={{
                height: 46,
                width: 46,
                borderRadius: 23,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#FFF2CC",
              }}
            >
              {t.cover ? (
                <Photo uri={t.cover} />
              ) : (
                <Label bold size={19} color="#906012">
                  {t.shop.slice(0, 1)}
                </Label>
              )}
            </View>
            <View
              style={{
                position: "absolute",
                bottom: -1,
                right: -2,
                backgroundColor: "#478DEF",
                borderWidth: 1.5,
                borderColor: c.card,
                borderRadius: 10,
                padding: 3,
              }}
            >
              <Store color="white" size={10} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Label size={16} bold lines={1} style={{ flex: 1 }}>
                {t.shop}
              </Label>
              <Label muted size={12}>
                {messageTime(t.updated)}
              </Label>
            </View>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Label muted lines={1} style={{ flex: 1 }}>
                {t.preview || "继续咨询"}
              </Label>
              <Badge count={t.unread} />
            </View>
          </View>
        </Tap>
      )}
    />
  );
}
type Goods = S.Store["products"][number];
function ProductLink({ p, shop }: { p: Goods; shop: string }) {
  const open = useOpenProduct(),
    { c } = useUI();
  return (
    <Tap
      accessibilityLabel={"查看商品 " + p.name}
      onPress={() => open(shop, p.id)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: c.card,
        padding: 10,
        borderRadius: 14,
      }}
    >
      {p.cover && (
        <View
          style={{ width: 58, height: 58, borderRadius: 9, overflow: "hidden" }}
        >
          <Photo uri={p.cover} />
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <Label bold lines={2}>
          {p.name}
        </Label>
        <Label bold color={c.gold}>
          {p.currency} {p.priceMinor / 100}
        </Label>
      </View>
      <ChevronRight size={16} color={c.sub} />
    </Tap>
  );
}
function Offer({
  shop,
  product,
  send,
  disabled,
}: {
  shop: string;
  product: string;
  send: () => void;
  disabled: boolean;
}) {
  const { c } = useUI(),
    q = useQuery(productOptions(shop, product));
  const [closed, close] = useState(false);
  if (closed) return null;
  return (
    <View
      style={{
        margin: 10,
        padding: 6,
        borderRadius: 16,
        backgroundColor: c.card,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 8,
        }}
      >
        <Label muted size={12}>
          你正在咨询的商品
        </Label>
        <Tap accessibilityLabel="关闭商品" onPress={() => close(true)}>
          <X size={17} color={c.sub} />
        </Tap>
      </View>
      {q.data ? (
        <>
          <ProductLink p={q.data} shop={shop} />
          <Tap
            disabled={disabled}
            onPress={send}
            style={{
              backgroundColor: yellow,
              borderRadius: 20,
              paddingVertical: 9,
              paddingHorizontal: 18,
              alignSelf: "flex-end",
            }}
          >
            <Label bold color="#181818">
              发送商品
            </Label>
          </Tap>
        </>
      ) : q.isPending ? (
        <Skeleton style={{ height: 60 }} />
      ) : (
        <Label muted>商品暂不可用</Label>
      )}
    </View>
  );
}
export function Chat(props: StackScreenProps<Routes, "Chat">) {
  const session = useAuthStore((s) => s.session);
  const nav = props.navigation;
  useEffect(() => {
    if (!session && nav.isFocused() && nav.canGoBack()) nav.popToTop();
  }, [session, nav]);
  return session ? (
    <ConversationScreen
      key={session.userId + ":" + props.route.params.id}
      {...props}
    />
  ) : null;
}
function ConversationScreen({
  route,
  navigation: nav,
}: StackScreenProps<Routes, "Chat">) {
  const { id, productId } = route.params,
    uid = useAuthStore((s) => s.session?.userId),
    focused = useIsFocused(),
    { c } = useUI(),
    { bottom } = useSafeAreaInsets();
  const cache = useQueryClient(),
    list = useRef<LegendListRef>(null);
  const [draft, setDraft] = useState(""),
    [sent, setSent] = useState(false);
  const q = useQuery({
    queryKey: ["chat", uid, id],
    queryFn: () => api.chats(id),
    enabled: !!uid && focused,
    refetchInterval: () => (cache.getQueryData(["chat-live"]) ? 15000 : 2000),
    retry: 1,
  });
  const thread = q.data?.threads[0],
    lines = q.data?.lines,
    last = lines?.at(-1)?.id;
  const [past, setPast] = useState<Awaited<ReturnType<typeof api.chats>>>();
  useEffect(() => {
    if (!lines?.length) return;
    // Keep the previous tail when new arrivals displace rows from the latest page.
    setPast((p) =>
      p
        ? {
            ...p,
            lines: Array.from(
              new Map([...p.lines, ...lines].map((l) => [l.id, l])).values(),
            ),
          }
        : p,
    );
  }, [lines]);
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      setActive(s === "active"),
    );
    return () => sub.remove();
  }, []);
  const older = useMutation({
    mutationFn: () => api.chats(id, (past?.lines ?? lines)?.[0]?.id),
    onSuccess: (p) =>
      setPast((prev) => ({
        ...p,
        lines: [...p.lines, ...(prev?.lines ?? lines ?? [])],
      })),
  });
  const send = useMutation({
    mutationFn: api.chat,
    retry: 1,
    onSuccess: async (_, a) => {
      if (a.type === "product") setSent(true);
      else if (a.type === "text")
        setDraft((old) => (old.trim() === a.text ? "" : old));
      await Promise.all(
        ["chats", "chat"].map((k) =>
          cache.invalidateQueries({ queryKey: [k] }),
        ),
      );
    },
    onError: () => Alert.alert("发送失败", "请检查网络后重试"),
  });
  useEffect(() => {
    if (!active || !focused || !uid || !last || !thread?.unread) return;
    void api
      .chat({ type: "read", id, through: last })
      .then(() => cache.invalidateQueries({ queryKey: ["chats", uid] }))
      .catch(() => {});
  }, [active, uid, focused, id, last, thread?.unread, q.dataUpdatedAt, cache]);
  useEffect(() => {
    if (!last) return;
    const handle = requestAnimationFrame(() =>
      list.current?.scrollToEnd({ animated: false }),
    );
    return () => cancelAnimationFrame(handle);
  }, [last]);
  const all = React.useMemo(
    () =>
      Array.from(
        new Map(
          [...(past?.lines ?? []), ...(lines ?? [])].map((l) => [l.id, l]),
        ).values(),
      ),
    [lines, past],
  );
  const disabled = send.isPending || !thread || !uid;
  const { height } = useReanimatedKeyboardAnimation();
  const keyboard = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottom, -height.value),
  }));
  useEffect(() => {
    if (!focused) return;
    const handler = Keyboard.addListener("keyboardDidShow", () =>
      list.current?.scrollToEnd({ animated: false }),
    );
    return () => handler.remove();
  }, [focused]);
  return (
    <Animated.View style={[{ flex: 1, backgroundColor: c.page }, keyboard]}>
      <View
        style={{
          height: 52,
          backgroundColor: c.card,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 12,
          gap: 10,
        }}
      >
        <Tap accessibilityLabel="返回" onPress={() => nav.goBack()}>
          <ChevronLeft color={c.ink} size={23} />
        </Tap>
        <Label bold size={16} lines={1} style={{ flex: 1 }}>
          {thread?.shop ?? "在线咨询"}
        </Label>
      </View>
      {q.isError && (
        <Tap onPress={() => void q.refetch()}>
          <Label muted>暂时无法获取会话，点击重试</Label>
        </Tap>
      )}
      {thread && uid ? (
        <LegendList
          ref={list}
          keyboardShouldPersistTaps="handled"
          data={all}
          keyExtractor={(l) => l.id}
          estimatedItemSize={78}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 14 }}
          ListHeaderComponent={
            (past ?? q.data)?.more ? (
              <Tap disabled={older.isPending} onPress={() => older.mutate()}>
                <Label muted style={{ textAlign: "center" }}>
                  查看更早消息
                </Label>
              </Tap>
            ) : null
          }
          ListEmptyComponent={
            <Label muted style={{ textAlign: "center", marginTop: 24 }}>
              你好，想了解店里的哪些商品？
            </Label>
          }
          renderItem={({ item: l, index }) => (
            <View style={{ marginBottom: 12 }}>
              {(index === 0 ||
                Date.parse(l.created) - Date.parse(all[index - 1].created) >
                  300000) && (
                <Label
                  size={11}
                  muted
                  style={{ textAlign: "center", marginVertical: 10 }}
                >
                  {new Date(l.created).toLocaleString("zh-CN")}
                </Label>
              )}
              <View
                style={{
                  alignSelf: l.staff ? "flex-start" : "flex-end",
                  maxWidth: "82%",
                }}
              >
                {l.hasImage ? (
                  <ChatPhoto key={l.id} uid={uid} id={id} line={l.id} />
                ) : l.product ? (
                  <View style={{ width: 236, maxWidth: "100%" }}>
                    <ProductLink p={l.product} shop={thread.shopId} />
                  </View>
                ) : (
                  <Label
                    size={15}
                    color={l.staff ? c.ink : "#191919"}
                    style={{
                      borderRadius: 15,
                      borderTopRightRadius: l.staff ? 15 : 4,
                      borderTopLeftRadius: l.staff ? 4 : 15,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      backgroundColor: l.staff ? c.card : yellow,
                    }}
                  >
                    {l.text}
                  </Label>
                )}
              </View>
            </View>
          )}
        />
      ) : (
        <View style={{ flex: 1, padding: 16 }}>
          {q.isPending && uid && <Skeleton style={{ height: 44 }} />}
        </View>
      )}
      {thread && productId && !sent && (
        <Offer
          shop={thread.shopId}
          product={productId}
          disabled={disabled}
          send={() =>
            send.mutate({ type: "product", id, key: randomUUID(), productId })
          }
        />
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          padding: 10,

          gap: 10,
          backgroundColor: c.card,
        }}
      >
        <PickPhoto
          disabled={disabled}
          send={(jpeg) =>
            send.mutate({ type: "image", id, key: randomUUID(), jpeg })
          }
        />
        <TextInput
          multiline
          editable={!!thread && !!uid}
          maxLength={1000}
          placeholder="输入消息…"
          placeholderTextColor={c.sub}
          value={draft}
          onChangeText={setDraft}
          style={{
            flex: 1,
            backgroundColor: c.soft,
            minHeight: 42,
            maxHeight: 106,
            borderRadius: 21,
            paddingHorizontal: 16,
            paddingVertical: 10,
            fontSize: 16,
            color: c.ink,
          }}
        />
        <Tap
          accessibilityLabel="发送"
          disabled={disabled || !draft.trim()}
          onPress={() =>
            send.mutate({
              type: "text",
              id,
              key: randomUUID(),
              text: draft.trim(),
            })
          }
          style={{ padding: 11, borderRadius: 22, backgroundColor: yellow }}
        >
          <Send size={19} color="#17191d" />
        </Tap>
      </View>
    </Animated.View>
  );
}
