import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import Constants from "expo-constants";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "./auth/store";
import { watchChats } from "@yellow-trip/contract/schemas";
import { api, apiOrigin } from "./api/client";
import { resolveChatNotification } from "./api/inbox";
import { useTripNav } from "./navigation";

export function usePush(setBottom: (tab: number) => void) {
  const session = useAuthStore((s) => s.session);
  const nav = useTripNav();
  const cache = useQueryClient();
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
      if (
        Platform.OS !== "android" ||
        !Constants.expoConfig?.extra?.fcmEnabled ||
        !session
      )
        return;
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
            queryKey: ["chat", session.userId, id],
            queryFn: () => api.chats(id),
            staleTime: 0,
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
      await notifications.setNotificationChannelAsync("interactions", {
        name: "互动消息",
        importance: notifications.AndroidImportance.DEFAULT,
      });
      if (!live) return;
      let permission = await notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain && live)
        permission = await notifications.requestPermissionsAsync();
      if (!live || !permission.granted) return;
      const expiresAt = session.expiresAt;
      const register = (device: { data: unknown }) => {
        if (
          live &&
          typeof device.data === "string" &&
          useAuthStore.getState().session?.token === session?.token
        )
          void api
            .pushDevice(device.data, expiresAt)
            .catch(() => console.warn("Push registration unavailable"));
      };
      register(await notifications.getDevicePushTokenAsync());
      if (!live) return;
      const changed = notifications.addPushTokenListener(register);
      cleanups.push(() => changed.remove());
    }
    void start().catch(() => console.warn("Push unavailable on this device"));
    return () => {
      live = false;
      for (const clean of cleanups) clean();
    };
  }, [cache, nav, session, setBottom]);
}
