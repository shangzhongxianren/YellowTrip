import React from "react";
import { useEvent } from "expo";
import type { VideoPlayer } from "expo-video";
import { Text } from "react-native";

export function AdLabel({
  player,
  ad,
}: {
  player: VideoPlayer;
  ad: { at: number; length: number };
}) {
  const currentTime =
    useEvent(player, "timeUpdate")?.currentTime ?? player.currentTime;
  const remaining = Math.ceil(ad.at + ad.length - currentTime);
  if (currentTime < ad.at || remaining <= 0) return null;
  return (
    <Text
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 44,
        right: 16,
        backgroundColor: "#000A",
        borderRadius: 8,
        padding: 6,
        color: "white",
        fontSize: 12,
      }}
    >
      广告 · {remaining} 秒
    </Text>
  );
}
