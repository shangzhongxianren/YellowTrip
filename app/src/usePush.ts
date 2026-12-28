import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import Constants from "expo-constants";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "./auth/store";
import { watchChats } from "@yellow-trip/contract/schemas";
import { api, apiOrigin } from "./api/client";
import { roomOptions } from "./queries/chat";
import { resolveChatNotification } from "./api/inbox";
import { useTripNav } from "./navigation";

type Notifications = typeof import("expo-notifications");
async function prepareChannel(n: Notifications) {
  if (Platform.OS === "android")
    await n.setNotificationChannelAsync("interactions", {
      name: "互动消息",
      importance: n.AndroidImportance.DEFAULT,
    });
}
let pending: ReturnType<Notifications["requestPermissionsAsync"]> | undefined;
export function requestNotificationAccess(n: Notifications) {
  return (pending ??= prepareChannel(n)
    .then(() => n.requestPermissionsAsync())
    .finally(() => {
      pending = undefined;
    }));
}

const permissionKey = ["notification-permission"] as const;
export function useNotificationAccess(enabled = true) {
  return useQuery({
    queryKey: permissionKey,
    enabled: enabled && (Platform.OS === "ios" || Platform.OS === "android"),
    queryFn: async () => {
      const notifications = await import("expo-notifications");
      return (await notifications.getPermissionsAsync()).granted;
    },
    retry: false,
  });
}
const fcmEnabled =
  Platform.OS === "android" && !!Constants.expoConfig?.extra?.fcmEnabled;

export function usePush(setBottom: (tab: number) => void) {
  const session = useAuthStore((s) => s.session);
  const nav = useTripNav();
  const cache = useQueryClient();
  const { data: granted } = useNotificationAccess(!!session && fcmEnabled);
  // The permission can change independently of the login session in Settings.
  useEffect(() => {
    if (!session || !fcmEnabled || !granted) return;
    let live = true;
    let listener: { remove(): void } | undefined;
    async function subscribe() {
      const notifications = await import("expo-notifications");
      if (!live || !session) return;
      const expiresAt = session.expiresAt;
      const register = (device: { data: unknown }) => {
        if (
          live &&
          typeof device.data === "string" &&
          useAuthStore.getState().session?.token === session.token
        )
          void api
            .pushDevice(device.data, expiresAt)
            .catch(() => console.warn("Push registration unavailable"));
      };
      register(await notifications.getDevicePushTokenAsync());
      if (live) listener = notifications.addPushTokenListener(register);
    }
    void subscribe().catch(() =>
      console.warn("Push unavailable on this device"),
    );
    return () => {
      live = false;
      listener?.remove();
    };
  }, [session, granted]);
  useEffect(() => {
    if (!session) return;
    const sync = () => {
      void cache.invalidateQueries({ queryKey: ["chats"] });
      void cache.invalidateQueries({ queryKey: ["chat"] });
    };
    const refresh = () => {
      sync();
      void cache.invalidateQueries({ queryKey: ["messages"] });
      void cache.invalidateQueries({ queryKey: ["unread"] });
    };
    const listen = () =>
      watchChats(apiOrigin, api.chatTicket, refresh, (b) => {
        cache.setQueryData(["chat-live"], b);
        if (!b) sync();
      });
    let stop = listen();
    const resume = AppState.addEventListener("change", (state) => {
      stop();
      cache.setQueryData(["chat-live"], false);
      if (state === "active") {
        refresh();
        void cache.invalidateQueries({ queryKey: permissionKey });
        stop = listen();
      }
    });
    const cleanups = [
      () => resume.remove(),
      () => {
        stop();
        cache.setQueryData(["chat-live"], false);
      },
    ];
    let live = true;
    async function start() {
      if (!fcmEnabled || !session) return;
      const notifications = await import("expo-notifications");
      if (!live) return;
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: live && AppState.currentState === "background",
          shouldShowList: live && AppState.currentState === "background",
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      let lastHandled: string | undefined;
      const open = (
        event: import("expo-notifications").NotificationResponse,
      ) => {
        const { content, trigger } = event.notification.request;
        const data = {
          ...(trigger && "remoteMessage" in trigger
            ? trigger.remoteMessage?.data
            : {}),
          ...content.data,
        };
        const message = data?.messageId;
        if (!live || typeof message !== "string" || message === lastHandled)
          return;
        lastHandled = message;
        notifications.clearLastNotificationResponse();
        refresh();
        setBottom(1);
        const state = nav.getState();
        const current = state.routes[state.index];
        if (
          current.name === "Chat" &&
          current.params &&
          "id" in current.params &&
          current.params.id === data.chatId
        )
          return;
        if (state.index > 0) nav.popToTop();
        void resolveChatNotification(data, (id) =>
          cache.fetchQuery({
            ...roomOptions(session.userId, id),
            retry: false,
          }),
        ).then((id) => {
          if (
            id &&
            live &&
            lastHandled === message &&
            nav.isFocused() &&
            useAuthStore.getState().session?.token === session.token
          )
            nav.push("Chat", { id });
        });
      };
      const received = notifications.addNotificationReceivedListener(refresh);
      const tapped =
        notifications.addNotificationResponseReceivedListener(open);
      cleanups.push(
        () => received.remove(),
        () => tapped.remove(),
      );
      const last = notifications.getLastNotificationResponse();
      if (last) open(last);
      const permission = await notifications.getPermissionsAsync();
      if (!live) return;
      if (!permission.granted && permission.canAskAgain) {
        await requestNotificationAccess(notifications);
        void cache.invalidateQueries({ queryKey: permissionKey });
      } else await prepareChannel(notifications);
    }
    void start().catch(() => console.warn("Push unavailable on this device"));
    return () => {
      live = false;
      for (const clean of cleanups) clean();
    };
  }, [cache, nav, session, setBottom]);
}
