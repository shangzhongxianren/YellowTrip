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

function windowStart() {
  "worklet";
  return { start: 0, last: 0, count: 0, slow: 0, worst: 0 };
}
function tick(w: ReturnType<typeof windowStart>, now: number) {
  "worklet";
  if (!w.count && !w.last) {
    w.start = w.last = now;
    return;
  }
  const delta = now - w.last;
  w.last = now;
  w.count++;
  if (delta > 18.4) w.slow++;
  w.worst = Math.max(delta, w.worst);
  const elapsed = now - w.start;
  if (elapsed < 3000) return;
  const result = {
    fps: Math.round((w.count * 10000) / elapsed) / 10,
    slowPercent: Math.round((w.slow * 1000) / w.count) / 10,
    worstMs: Math.round(w.worst),
  };
  w.count = w.slow = w.worst = 0;
  w.start = now;
  return result;
}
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
  const [start] = React.useState(Date.now);
  const focused = useIsFocused();
  const seen = React.useRef(0);
  React.useLayoutEffect(() => {
    if (!updated || !enabled || !focused || seen.current === updated) return;
    const now = Date.now();
    const cached = updated < start || updated < seen.current;
    const cancel = paint(
      name,
      cached ? "cachedBody" : "responseBody",
      cached ? now : updated,
    );
    seen.current = updated;
    return cancel;
  }, [name, updated, enabled, focused, start]);
}
const keys: Record<string, string[]> = {
  Home: ["home", "feed", "regions", "unread", "saved", "messages"],
  Messages: ["messages", "unread"],
  Mine: ["saved"],
  Topic: ["feed"],
  Person: ["person"],
  Connections: ["connections"],
  Shop: ["shop", "reviews"],
  Product: ["product", "reviews"],
  Block: ["shop", "reviews"],
  StoreFavorites: ["store-favorites"],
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
          backgroundColor: "white",
          gap: 18,
        }}
      >
        <Text style={{ color: "#252525" }}>页面加载遇到问题</Text>
        <Pressable
          accessibilityRole="button"
          disabled={this.state.busy}
          style={{
            paddingHorizontal: 30,
            paddingVertical: 12,
            backgroundColor: "#ffd700",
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
          <Text style={{ color: "#141414" }}>
            {this.state.busy ? "加载中…" : "重试"}
          </Text>
        </Pressable>
      </View>
    );
  }
}
export function Page({
  name,
  children,
}: {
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
            predicate: (q) => !!keys[name]?.includes(String(q.queryKey[0])),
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
