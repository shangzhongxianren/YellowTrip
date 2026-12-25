import React from "react";
import { View, StyleSheet } from "react-native";
import { SvgXml } from "react-native-svg";
import { artwork } from "../../artwork";
import { useUI } from "../../hooks/useUI";
import { Icon, yellow } from "../../components";
export default function Launch({ onLayout }: { onLayout: () => void }) {
  const { width, height, dark, c } = useUI();
  const theme = dark ? "dark" : "light";
  const scale = Math.min(width / 390, height / 844);
  const coast = Math.min(width, height * 0.57);
  return (
    <View
      testID="launch"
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
    </View>
  );
}
