import { useState, useRef, useEffect } from "react";
import { Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useVideoPlayer, type VideoPlayer } from "expo-video";
import { metric } from "../../../monitoring/sentry";
import { selectVideo } from "./videoSource";
let wifi = false;
if (Platform.OS !== "web")
  NetInfo.addEventListener((state) => {
    wifi =
      state.type === "wifi" &&
      state.isConnected === true &&
      !state.details?.isConnectionExpensive;
  });
export function useClip(
  url: string,
  page: string,
  setup?: (p: VideoPlayer) => void,
  near = true,
) {
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const selected = useRef<{
    url: string;
    uri: string;
    start: number;
    done: boolean;
  } | null>(null);
  const load = near || loaded === url;
  useEffect(() => {
    if (near) setLoaded(url);
  }, [near, url]);
  if (load && selected.current?.url !== url)
    selected.current = {
      url,
      uri: selectVideo(url, wifi),
      start: Date.now(),
      done: false,
    };
  const uri = failed === url ? url : selected.current?.uri;
  const player = useVideoPlayer(
    load && uri ? { uri, useCaching: Platform.OS !== "web" } : null,
    (p) => {
      if (Platform.OS !== "web")
        p.bufferOptions = {
          minBufferForPlayback: 0.65,
          preferredForwardBufferDuration: 8,
        };
      setup?.(p);
    },
  );
  useEffect(() => {
    if (!load || uri === url) return;
    function fallback() {
      setFailed(url);
    }
    const sub = player.addListener("statusChange", (e) => {
      if (e.status === "error") fallback();
    });
    if (player.status === "error") fallback();
    return () => sub.remove();
  }, [player, url, load, uri]);
  function firstFrame() {
    const clip = selected.current;
    if (!load || !uri || !clip || clip.done || clip.url !== url) return;
    clip.done = true;
    metric(page, "videoFirstFrame", {
      ms: Date.now() - clip.start,
      wifi: Number(uri.endsWith(".wifi.mp4")),
      original: Number(uri === url),
    });
  }
  return { player, firstFrame, load };
}
