import React from "react";
import Animated, { FadeOut } from "react-native-reanimated";
import { View, StyleSheet, Text, ActivityIndicator } from "react-native";
import type { UpdateStatus } from "../../ota";
import { SvgXml } from "react-native-svg";
import { artwork } from "../../artwork";
import { useUI } from "../../hooks/useUI";
import { Icon, yellow } from "../../components";
export default function Launch({
  onLayout,
  status,
}: {
  onLayout: () => void;
  status?: UpdateStatus;
}) {
  const { width, height, dark, c } = useUI();
  const theme = dark ? "dark" : "light";
  const scale = Math.min(width / 390, height / 844);
  const coast = Math.min(width, height * 0.57);
  return (
    <Animated.View
      exiting={status ? FadeOut.duration(180) : undefined}
      testID="launch"
      collapsable={false}
      onLayout={onLayout}
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: c.card, alignItems: "center" },
      ]}
    >
      <View
        accessible
        accessibilityLabel="Yellow Trip"
        style={{
          position: "absolute",
          top: height * 0.41 - 76 * scale,
          alignItems: "center",
          gap: 21 * scale,
        }}
      >
        <SvgXml
          xml={artwork["brand/yellow-trip"]}
          width={96 * scale}
          height={96 * scale}
        />
        <SvgXml
          xml={artwork[`brand/wordmark-${theme}`]}
          width={184 * scale}
          height={35.2 * scale}
        />
      </View>
      <View
        style={{
          position: "absolute",
          bottom: 0,
          width: coast,
          height: (coast * 330) / 390,
        }}
      >
        <SvgXml
          xml={artwork[`brand/shenzhen-${theme}`]}
          width="100%"
          height="100%"
        />
        <View style={{ position: "absolute", left: "46.67%", top: "10%" }}>
          <Icon name="plane" size={(coast * 25) / 390} fill={yellow} />
        </View>
      </View>
      {status && (
        <View
          testID="ota-status"
          style={{
            position: "absolute",
            top: height * 0.54,
            alignItems: "center",
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {status.percent === undefined &&
              status.message.startsWith("正在") && (
                <ActivityIndicator size="small" color={c.gold} />
              )}
            <Text
              accessibilityLiveRegion="polite"
              style={{
                color: c.sub,
                fontSize: 13,
                fontVariant: ["tabular-nums"],
              }}
            >
              {status.message}
              {status.percent !== undefined ? `  ${status.percent}%` : ""}
            </Text>
          </View>
          {status.percent !== undefined && (
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="更新下载进度"
              accessibilityValue={{ min: 0, max: 100, now: status.percent }}
              style={{
                width: 176 * scale,
                height: 4,
                borderRadius: 2,
                backgroundColor: c.line,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${status.percent}%`,
                  height: "100%",
                  backgroundColor: yellow,
                }}
              />
            </View>
          )}
        </View>
      )}
    </Animated.View>
  );
}
