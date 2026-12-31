import React from "react";
import { AppState, Platform, Pressable, Text, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import {
  useFrameCallback,
  useSharedValue,
  runOnJS,
} from "react-native-reanimated";
import { useAuthStore } from "../auth/store";
import { metric, failure, focus } from "./sentry";

import { windowStart, tick } from "./frames";
function Frames({ name }: { name: string }) {
  const ui = useSharedValue(windowStart());
  useFrameCallback(
    React.useCallback(
      ({ timestamp }: { timestamp: number }) => {
        "worklet";
        const w = { ...ui.value };
        const sample = tick(w, timestamp);
        ui.value = w;
        if (sample && Platform.OS !== "web")
          runOnJS(metric)(name, "uiFrames", sample);
      },
      [ui, name],
    ),
  );
  React.useEffect(() => {
    focus(name);
    const w = windowStart();
    let id: number;
    function frame() {
      const sample = tick(w, performance.now());
      if (sample) metric(name, "jsFrames", sample);
      id = requestAnimationFrame(frame);
    }
    frame();
    return () => cancelAnimationFrame(id);
  }, [name]);
  return null;
}
function Foreground({ name }: { name: string }) {
  const [active, set] = React.useState(AppState.currentState !== "background");
  React.useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => set(s === "active"));
    return () => sub.remove();
  }, []);
  return active ? <Frames name={name} /> : null;
}
function paint(name: string, phase: string, start: number) {
  let id = requestAnimationFrame(() => {
    id = requestAnimationFrame(() =>
      metric(name, phase, { ms: Math.max(0, Date.now() - start) }),
    );
  });
  return () => cancelAnimationFrame(id);
}
function Initial({ name }: { name: string }) {
  const [start] = React.useState(Date.now);
  React.useLayoutEffect(() => paint(name, "initial", start), [name, start]);
  return null;
}
export function useBodyPaint(name: string, updated: number, enabled = true) {
  const visibleSince = React.useRef<number | null>(Date.now());
  const focused = useIsFocused();
  const auth = useAuthStore((s) => s.open);
  const seen = React.useRef(0);
  React.useLayoutEffect(() => {
    if (!enabled || !focused || auth) {
      visibleSince.current = null;
      return;
    }
    const now = Date.now();
    visibleSince.current ??= now;
    if (!updated || seen.current === updated) return;
    const cached = updated < visibleSince.current || updated < seen.current;
    const cancel = paint(
      name,
      cached ? "cachedBody" : "responseBody",
      cached ? now : updated,
    );
    seen.current = updated;
    return cancel;
  }, [name, updated, enabled, focused, auth]);
}
const keys: Record<string, string[]> = {
  Home: ["home", "feed", "regions", "unread", "saved", "messages"],
  Map: ["map-shops"],
  Messages: ["messages", "unread"],
  MessageGroup: ["messages", "unread"],
  Mine: ["saved", "person"],
  Topic: ["feed"],
  Person: ["person"],
  Connections: ["connections"],
  Shop: ["shop", "reviews"],
  Product: ["product", "reviews"],
  Block: ["shop", "reviews"],
  StoreFavorites: ["store-favorites", "saved"],
  WriteReview: ["reviews"],
  PostDetail: ["post", "comments", "replies"],
  Video: ["post", "comments", "replies"],
};
class Boundary extends React.Component<
  React.PropsWithChildren<{ name: string; retry: () => Promise<void> }>
> {
  state = { failed: false, busy: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    failure(error, "render", this.props.name);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFDF9",
          gap: 18,
        }}
      >
        <Text style={{ color: "#302A23" }}>页面加载遇到问题</Text>
        <Pressable
          accessibilityRole="button"
          disabled={this.state.busy}
          style={{
            paddingHorizontal: 30,
            paddingVertical: 12,
            backgroundColor: "#FDD803",
            borderRadius: 24,
          }}
          onPress={async () => {
            this.setState({ busy: true });
            try {
              await this.props.retry();
              this.setState({ failed: false });
            } catch (e) {
              failure(e, "retry", this.props.name);
            } finally {
              this.setState({ busy: false });
            }
          }}
        >
          <Text style={{ color: "#34270F" }}>
            {this.state.busy ? "加载中…" : "重试"}
          </Text>
        </Pressable>
      </View>
    );
  }
}
export function Page({
  name,
  entity,
  item,
  children,
}: {
  entity?: string;
  item?: string;
  name: string;
  children: React.ReactNode;
}) {
  const client = useQueryClient();
  return (
    <Boundary
      name={name}
      retry={() =>
        client.invalidateQueries(
          {
            predicate: ({ queryKey: [type, id, product, reviewItem] }) => {
              if (
                !keys[name]?.includes(String(type)) ||
                (entity && id !== entity)
              )
                return false;
              if (type === "product") return product === item;
              if (type === "reviews" && item) return reviewItem === item;
              return true;
            },
            refetchType: "all",
          },
          { throwOnError: true },
        )
      }
    >
      <Initial key={name} name={name} />
      {name === "Auth" ? (
        <Foreground name={name} />
      ) : (
        name !== "Home" && <Active name={name} />
      )}
      {children}
    </Boundary>
  );
}
export function Active({ name }: { name: string }) {
  const focused = useIsFocused(),
    auth = useAuthStore((s) => s.open);
  return focused && !auth ? <Foreground key={name} name={name} /> : null;
}
