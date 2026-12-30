import { useEffect, useState } from "react";
import { Platform } from "react-native";
import type { VideoPlayer } from "expo-video";

export const bufferGoal = 15;

// Expo reports zero while ExoPlayer is loading. Let the decoder become
// ready first, then hold playback while it downloads the rest of the window.
export function useBufferedPlayback(player: VideoPlayer, active: boolean) {
  const [percent, setPercent] = useState<number | null>(null);
  useEffect(() => {
    if (!active) {
      player.pause();
      setPercent(null);
      return;
    }
    let timer: ReturnType<typeof setInterval> | undefined;
    let hide: ReturnType<typeof setTimeout> | undefined;
    let waiting = false;
    let lastEnd = -1;
    let changedAt = Date.now();
    function stopChecking() {
      clearTimeout(hide);
      clearInterval(timer);
      timer = undefined;
    }
    function start(complete: boolean) {
      stopChecking();
      if (waiting && complete) {
        setPercent(100);
        hide = setTimeout(() => setPercent(null), 220);
      } else setPercent(null);
      waiting = false;
      player.play();
    }
    function check() {
      if (player.status !== "readyToPlay") return;
      const position = player.currentTime;
      const end = player.bufferedPosition;
      const remaining = player.duration - position;
      const target =
        remaining > 0 ? Math.min(bufferGoal, remaining) : bufferGoal;
      const ahead = Number.isFinite(end) ? Math.max(0, end - position) : 0;
      if (
        ahead >= target ||
        (remaining > 0 && remaining <= bufferGoal && ahead + 0.05 >= remaining)
      ) {
        start(true);
        return;
      }
      if (end > lastEnd) {
        lastEnd = end;
        changedAt = Date.now();
      }
      // AVPlayer may stop fetching while paused. Defer to its stall protection in that case.
      if (Platform.OS === "ios" && Date.now() - changedAt >= 10000)
        return start(false);
      waiting = true;
      setPercent(Math.floor((100 * ahead) / target));
    }
    function sync() {
      stopChecking();
      if (Platform.OS === "web") {
        setPercent(player.status === "loading" ? 0 : null);
        player.play();
        return;
      }
      player.pause();
      if (player.status !== "readyToPlay") {
        waiting = player.status === "loading";
        setPercent(waiting ? 0 : null);
        return;
      }
      lastEnd = -1;
      changedAt = Date.now();
      timer = setInterval(check, 150);
      check();
    }
    const sub = player.addListener("statusChange", sync);
    sync();
    return () => {
      sub.remove();
      stopChecking();
    };
  }, [player, active]);
  return active ? percent : null;
}
