import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useEventListener } from "expo";
import type { VideoPlayer } from "expo-video";
import { Label, yellow } from "../../../components";
import { clock } from "../../../videoTime";

export function BufferStatus({
  player,
  paused = false,
  rotate = false,
}: {
  player?: VideoPlayer;
  paused?: boolean;
  rotate?: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        rotate && { transform: [{ rotate: "90deg" }] },
      ]}
    >
      {player && paused ? <BufferedTime player={player} /> : <Waiting />}
    </View>
  );
}

function Waiting() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <View style={styles.badge}>
      <ActivityIndicator size="small" color={yellow} />
      <Label size={12} color="white">
        缓冲中
      </Label>
    </View>
  ) : null;
}

function BufferedTime({ player }: { player: VideoPlayer }) {
  const [end, setEnd] = useState(player.bufferedPosition);
  useEventListener(player, "timeUpdate", ({ bufferedPosition }) =>
    setEnd(bufferedPosition),
  );
  if (
    !Number.isFinite(end) ||
    end <= 0 ||
    end < player.currentTime ||
    !(player.duration > 0)
  )
    return null;
  return (
    <View style={[styles.badge, { transform: [{ translateY: 54 }] }]}>
      <Label size={12} color="white">
        已缓冲至 {clock(Math.min(end, player.duration))}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#000a",
    borderRadius: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
