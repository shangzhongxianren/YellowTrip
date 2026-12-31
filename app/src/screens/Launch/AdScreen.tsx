import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NetworkImage } from "../../components/NetworkImage";
import { VideoView } from "expo-video";
import { ArrowRight } from "lucide-react-native";
import type { SplashAd } from "@yellow-trip/contract/schemas";
import { api } from "../../api/client";
import { Label, Tap } from "../../components";
import { useClip } from "../PostDetail/hooks/useClip";

export function useLaunchAd(updated: boolean, skip: boolean) {
  const [ad, setAd] = useState<SplashAd>();
  const [done, setDone] = useState(skip);
  const [loaded, mark] = useState(false);
  const close = useCallback(() => setDone(true), []);
  const ready = useCallback(() => mark(true), []);
  useEffect(() => {
    if (skip || done) return;
    const request = new AbortController();
    void api
      .launchAd(request.signal)
      .then(({ ad: item }) => {
        if (request.signal.aborted) return;
        if (item?.enabled) setAd(item);
        else close();
      })
      .catch(() => {
        if (!request.signal.aborted) close();
      });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") close();
    });
    return () => {
      request.abort();
      sub.remove();
    };
  }, [skip, done, close]);
  useEffect(() => {
    if (skip) {
      close();
      return;
    }
    // Give a slow network only a bounded grace period after the OTA gate.
    if (!updated || done || loaded) return;
    const timer = setTimeout(close, 850);
    return () => clearTimeout(timer);
  }, [updated, done, loaded, skip, close]);
  return {
    ad: done || skip ? undefined : ad,
    settled: done || loaded || skip,
    loaded: ready,
    close,
  };
}

function Clip({
  url,
  visible,
  loaded,
}: {
  url: string;
  visible: boolean;
  loaded: () => void;
}) {
  const [frame, show] = useState(false);
  const { player, firstFrame } = useClip(url, "LaunchAd", (p) => {
    p.muted = true;
    p.loop = true;
    p.audioMixingMode = "mixWithOthers";
  });
  useEffect(() => {
    if (visible) player.play();
  }, [player, visible]);
  return (
    <>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls={false}
        contentFit="cover"
        surfaceType="textureView"
        onFirstFrameRender={() => {
          firstFrame();
          show(true);
          loaded();
        }}
      />
      {!frame && (
        <NetworkImage
          uri={url.replace(/\.(mp4|m3u8)$/i, ".v1.poster.jpg")}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          onDisplay={loaded}
        />
      )}
    </>
  );
}
type Props = {
  ad: SplashAd;
  visible: boolean;
  loaded: () => void;
  close: () => void;
  open: (shop: string) => void;
};
export function AdScreen({ ad, visible, loaded, close, open }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const [left, setLeft] = useState(ad.seconds);
  const finished = useRef(false);
  const dismiss = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    close();
  }, [close]);
  useEffect(() => {
    if (!visible) return;
    const deadline = Date.now() + ad.seconds * 1000;
    const timer = setInterval(
      () => setLeft(Math.max(1, Math.ceil((deadline - Date.now()) / 1000))),
      250,
    );
    const end = setTimeout(dismiss, ad.seconds * 1000);
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      dismiss();
      return true;
    });
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      back.remove();
    };
  }, [ad.seconds, visible, dismiss]);
  return (
    <View
      accessibilityViewIsModal
      pointerEvents={visible ? "auto" : "none"}
      style={[StyleSheet.absoluteFill, { backgroundColor: "#1F1B17" }]}
    >
      {ad.kind === "video" ? (
        <Clip url={ad.mediaUrl} visible={visible} loaded={loaded} />
      ) : (
        <NetworkImage
          uri={ad.mediaUrl}
          contentFit="cover"
          onDisplay={loaded}
          onError={dismiss}
          style={StyleSheet.absoluteFill}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="广告，进入店铺"
        style={StyleSheet.absoluteFill}
        onPress={() => {
          if (finished.current || !visible) return;
          dismiss();
          open(ad.shopId);
        }}
      >
        <View
          style={{
            position: "absolute",
            top: top + 16,
            left: 18,
            backgroundColor: "#261D16B8",
            paddingVertical: 4,
            paddingHorizontal: 8,
            borderRadius: 12,
          }}
        >
          <Label color="white" size={12}>
            广告
          </Label>
        </View>
        <View
          style={{
            position: "absolute",
            bottom: bottom + 26,
            left: 28,
            right: 28,
            paddingVertical: 15,
            paddingHorizontal: 22,
            borderRadius: 32,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#FFF8DFF7",
          }}
        >
          <Label color="#181818" bold size={16}>
            进入店铺
          </Label>
          <ArrowRight size={19} color="#181818" />
        </View>
      </Pressable>
      <Tap
        accessibilityLabel="跳过广告"
        onPress={dismiss}
        style={{
          position: "absolute",
          top: top + 10,
          right: 16,
          paddingVertical: 9,
          paddingHorizontal: 16,
          borderRadius: 24,
          backgroundColor: "#261D16B8",
        }}
      >
        <Label size={13} color="white">
          跳过 {left} s
        </Label>
      </Tap>
    </View>
  );
}
