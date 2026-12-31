import React, { useState } from "react";
import { Switch, View, StyleSheet, I18nManager } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { Check, Minus } from "lucide-react-native";
import { useUI, yellow, onYellow } from "../hooks/useUI";

type Props = {
  accessibilityLabel: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
};

export function TripSwitch(props: Props) {
  const { value, disabled } = props;
  const { c, dark } = useUI();
  const [focused, setFocused] = useState(false);
  const direction = I18nManager.isRTL ? -1 : 1;
  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateX: withTiming(value ? 20 * direction : 0, { duration: 160 }) },
    ],
  }));
  const Mark = value ? Check : Minus;
  return (
    <View style={styles.slot}>
      {/* Keep native dragging, keyboard behavior and switch semantics. */}
      <Switch
        {...props}
        hitSlop={10}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.control}
        trackColor={{ false: "transparent", true: "transparent" }}
        thumbColor="transparent"
        ios_backgroundColor="transparent"
      />
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.track,
          {
            backgroundColor: value ? yellow : dark ? "#655F54" : "#D6CFC2",
            boxShadow: focused
              ? `0 0 0 2px ${c.card}, 0 0 0 4px ${c.gold}`
              : value
                ? c.glow
                : undefined,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Animated.View style={[styles.thumb, motion]}>
          <Mark
            size={13}
            strokeWidth={3}
            color={value ? onYellow : "#746D60"}
          />
        </Animated.View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  slot: {
    width: 46,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  control: { width: 46, height: 26, opacity: 0.02 },
  track: { ...StyleSheet.absoluteFillObject, borderRadius: 13, padding: 3 },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 1px 3px rgba(57, 40, 9, 0.24)",
  },
});
