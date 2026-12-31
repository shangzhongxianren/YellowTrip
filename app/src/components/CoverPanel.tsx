import React from "react";
import { Platform, View } from "react-native";
import { Image } from "expo-image";
import { imageTone } from "@yellow-trip/contract/schemas";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useUI } from "../hooks/useUI";
import { Photo } from "./index";
import { NetworkImage, ImageSkeleton } from "./NetworkImage";

const fallback = "#49342A";
const base83 =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";

// The DC term encodes the representative RGB without decoding the full BlurHash.
async function sample(uri: string) {
  if (Platform.OS === "web") {
    const photo = new window.Image();
    photo.crossOrigin = "anonymous";
    photo.src = uri;
    await photo.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(photo, 0, 0, 16, 16);
    const pixels = ctx.getImageData(0, 0, 16, 16).data;
    const sums = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4)
      for (let j = 0; j < 3; j++) sums[j] += pixels[i + j] ** 2;
    return sums.map((s) => Math.sqrt(s / 256));
  }
  const file = await Image.getCachePathAsync(uri);
  const thumb = await Image.loadAsync(
    file && !file.startsWith("file:") ? "file://" + file : file || uri,
    { maxWidth: 32, maxHeight: 32 },
  );
  try {
    const hash = await Image.generateBlurhashAsync(thumb, [2, 2]);
    if (!hash) throw Error("missing hash");
    const rgb = Array.from(hash.slice(2, 6)).reduce(
      (n, ch) => n * 83 + base83.indexOf(ch),
      0,
    );
    return [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
  } finally {
    thumb.release();
  }
}
async function tone(uri: string) {
  const rgb = await sample(uri);
  return imageTone(rgb);
}
function options(uri: string) {
  return {
    queryKey: ["cover-tone", uri],
    queryFn: () => tone(uri),
    staleTime: Infinity,
    gcTime: 1800000,
    retry: false as const,
  };
}
// Older records may lack a stored tone. Sample their cached icon while the list is visible.
export function usePrimeCover() {
  const cache = useQueryClient();
  return (uri?: string | null) => {
    if (uri && !uri.startsWith("https://mock.yellowtrip.example/"))
      void cache.prefetchQuery(options(uri));
  };
}
export function CoverPanel({
  uri,
  children,
  ratio = 0.68,
  loading = false,
  storedTone,
}: {
  uri?: string | null;
  children: React.ReactNode;
  ratio?: number;
  loading?: boolean;
  storedTone?: string | null;
}) {
  const { width } = useUI();
  const [ready, setReady] = React.useState("");
  const { data: sampled } = useQuery({
    ...options(uri ?? ""),
    enabled: !storedTone && !!uri && ready === uri,
  });
  const color =
    storedTone ?? sampled ?? (loading || uri ? "#3D4640" : fallback);
  const h = uri || loading ? Math.round(width * ratio) : 88;
  return (
    <View style={{ backgroundColor: color }}>
      <View style={{ height: h }}>
        {loading ? (
          <ImageSkeleton immediate />
        ) : uri?.startsWith("https://mock.yellowtrip.example/") ? (
          <Photo uri={uri} ratio={ratio} />
        ) : uri ? (
          <NetworkImage
            uri={uri}
            style={{ width: "100%", height: h }}
            onDisplay={() => setReady(uri)}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 92,
          }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0} />
                <Stop offset="1" stopColor={color} stopOpacity={0.94} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#fade)" />
          </Svg>
        </View>
      </View>
      <View
        style={{
          backgroundColor: color,
          marginTop: -32,
          borderTopLeftRadius: 36,
          borderTopRightRadius: 36,
          paddingHorizontal: 22,
          paddingTop: 24,
          paddingBottom: 22,
        }}
      >
        {children}
      </View>
    </View>
  );
}
