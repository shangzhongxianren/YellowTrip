import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Label, yellow } from "../../../components";

export function BufferStatus({
  percent = 0,
  rotate = false,
}: {
  percent?: number;
  rotate?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        rotate && { transform: [{ rotate: "90deg" }] },
      ]}
    >
      <View style={styles.badge}>
        <ActivityIndicator size="small" color={yellow} />
        <Label size={12} color="white">
          缓冲中 {percent}%
        </Label>
      </View>
    </View>
  ) : null;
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
