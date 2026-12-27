import { useEffect, useMemo, useState } from "react";
import {
  AppState,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

// LegendList's viewport excludes the fixed author bar and comment composer.
// Layout offsets are local to the header, which starts at content offset zero.
export function useVideoViewport(focused: boolean) {
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    if (!focused) setMuted(true);
  }, [focused]);
  const [near, setNear] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => sub.remove();
  }, []);
  const events = useMemo(() => {
    let top = 0,
      viewport = 0,
      body: number | undefined,
      current: string | undefined;
    const frames = new Map<string, { y: number; height: number }>();
    let last: string[] = [];
    function update() {
      if (!frames.size && !last.length && current === undefined) return;
      const next: string[] = [];
      let winner: string | undefined,
        distance = Infinity;
      for (const [id, frame] of frames) {
        if (body === undefined || !frame.height) continue;
        const y = body + frame.y - top;
        if (y < viewport * 1.4 && y + frame.height > -viewport * 0.4)
          next.push(id);
        if (y < 0 || y + frame.height > viewport) continue;
        const delta = Math.abs(y + (frame.height - viewport) / 2);
        if (delta < distance) {
          distance = delta;
          winner = id;
        }
      }
      if (next.length !== last.length || next.some((id, i) => last[i] !== id)) {
        last = next;
        setNear(next);
      }
      if (current !== winner) {
        current = winner;
        setActive(winner);
      }
    }
    return {
      onLayout({ nativeEvent: { layout } }: LayoutChangeEvent) {
        viewport = layout.height;
        setHeight(viewport);
        update();
      },
      onScroll({
        nativeEvent: { contentOffset },
      }: NativeSyntheticEvent<NativeScrollEvent>) {
        top = contentOffset.y;
        update();
      },
      onBody({ nativeEvent: { layout } }: LayoutChangeEvent) {
        body = layout.y;
        update();
      },
      measure(id: string, event?: LayoutChangeEvent) {
        if (event) frames.set(id, event.nativeEvent.layout);
        else frames.delete(id);
        update();
      },
    };
  }, []);
  return {
    ...events,
    muted,
    setMuted,
    near: focused && foreground ? near : [],
    active: focused && foreground ? active : undefined,
    height,
  };
}
export type VideoViewport = ReturnType<typeof useVideoViewport>;
