import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useUI } from "../hooks/useUI";

// A decorative layer only. Keep the safe area and all touch targets unchanged.
export function Daylight({
  sprig = false,
  fadeOut = false,
}: {
  sprig?: boolean;
  fadeOut?: boolean;
}) {
  const { c, dark } = useUI();
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  if (!dark) return null;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient
            id={id}
            x1="0%"
            y1="0%"
            x2={fadeOut ? "0%" : "12%"}
            y2="100%"
          >
            <Stop offset="0%" stopColor={c.honey} />
            <Stop
              offset="100%"
              stopColor={fadeOut ? c.honey : c.card}
              stopOpacity={fadeOut ? 0 : 1}
            />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {sprig && (
        <Svg
          width={138}
          height={148}
          viewBox="0 0 138 148"
          style={styles.sprig}
        >
          <Path
            d="M144 -6 Q80 24 35 140 M99 26 Q74 41 43 42 M79 56 Q75 74 86 99 M57 90 Q42 99 12 96"
            stroke={c.leaf}
            strokeWidth={1.3}
            fill="none"
          />
          <Path
            fill={c.leaf}
            d="M86 33 Q43 8 15 42 Q52 54 86 33 M79 60 Q70 102 108 127 Q112 83 79 60 M55 91 Q24 70 1 96 Q26 107 55 91 M112 15 Q90 56 125 85 Q141 47 112 15"
          />
        </Svg>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  sprig: { position: "absolute", right: 0, top: 0, opacity: 0.13 },
});
