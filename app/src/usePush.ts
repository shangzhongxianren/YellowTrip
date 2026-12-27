import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import Constants from "expo-constants";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "./auth/store";
import { api } from "./api/client";
import { useTripNav } from "./navigation";

export function usePush(setBottom: (tab: number) => void) {
  const session = useAuthStore((s) => s.session);
  const nav = useTripNav();
  const cache = useQueryClient();
  useEffect(() => {
    if (!session) return;
    const refresh = () => {
      void cache.invalidateQueries({ queryKey: ["messages"] });
      void cache.invalidateQueries({ queryKey: ["unread"] });
    };
    const resume = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const cleanups = [() => resume.remove()];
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
          shouldShowBanner: live,
          shouldShowList: live,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      const open = () => {
        if (!live) return;
        refresh();
        nav.popToTop();
        setBottom(1);
        notifications.clearLastNotificationResponse();
      };
      const received = notifications.addNotificationReceivedListener(refresh);
      const tapped =
        notifications.addNotificationResponseReceivedListener(open);
      cleanups.push(
        () => received.remove(),
        () => tapped.remove(),
      );
      if (
        notifications.getLastNotificationResponse()?.notification.request
          .content.data?.messageId
      )
        open();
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
