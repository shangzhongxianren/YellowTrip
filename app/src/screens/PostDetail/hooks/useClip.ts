import { api, apiOrigin } from "../../../api/client";
import { guard, useAuthStore } from "../../../auth/store";
import { useState, useRef, useEffect } from "react";
import { Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useVideoPlayer, type VideoPlayer } from "expo-video";
import { metric } from "../../../monitoring/sentry";
import { bufferGoal } from "./useBufferedPlayback";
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

  const hls = url.endsWith(".m3u8");
  const launch = page === "LaunchAd";
  const user = useAuthStore((s) => s.session?.userId);
  const login = hls && !launch && !user;
  const [attempt, reload] = useState(0);
  const [access, setAccess] = useState<{
    id: string;
    path: string;
    at: number;
    length: number;
  }>();
  const id = JSON.stringify([url, user, attempt, launch]);
  useEffect(() => {
    if (!load || !hls || login) return;
    const controller = new AbortController();
    void api
      .playback(url, launch, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setAccess({ ...data, id });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setAccess({ id, path: "", at: 0, length: 0 });
      });
    return () => controller.abort();
  }, [id, url, hls, load, login, launch]);
  const ticket = access?.id === id ? access : undefined;
  const uri = hls
    ? ticket?.path
      ? apiOrigin + ticket.path
      : undefined
    : failed === url
      ? url
      : selected.current?.uri;
  const denied = login || ticket?.path === "";
  function retry() {
    if (login) void guard();
    else reload((n) => n + 1);
  }

  const player = useVideoPlayer(
    load && uri
      ? {
          uri,
          contentType: hls ? "hls" : "auto",
          useCaching: !hls && Platform.OS !== "web",
        }
      : null,
    (p) => {
      if (Platform.OS !== "web")
        p.bufferOptions = {
          minBufferForPlayback: 0.65,
          preferredForwardBufferDuration: launch || !setup ? 8 : bufferGoal + 5,
          prioritizeTimeOverSizeThreshold: !launch && !!setup,
        };
      setup?.(p);
    },
  );
  useEffect(() => {
    if (hls || !load || uri === url) return;
    function fallback() {
      setFailed(url);
    }
    const sub = player.addListener("statusChange", (e) => {
      if (e.status === "error") fallback();
    });
    if (player.status === "error") fallback();
    return () => sub.remove();
  }, [player, url, load, uri, hls]);
  function firstFrame() {
    const clip = selected.current;
    if (!load || !uri || !clip || clip.done || clip.url !== url) return;
    clip.done = true;
    metric(page, "videoFirstFrame", {
      ms: Date.now() - clip.start,
      wifi: Number(uri.endsWith(".wifi.mp4")),
      original: Number(uri === url),
      hls: Number(hls),
    });
  }
  return {
    player,
    firstFrame,
    load,
    hls,
    login,
    denied,
    retry,
    ad: ticket?.length ? ticket : undefined,
  };
}
