import React, { useEffect } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { useUI } from "../hooks/useUI";
export function Spinner({
  size = 20,
  color,
}: {
  size?: number;
  color?: string;
}) {
  const { c } = useUI();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(
      withTiming(360, { duration: 800, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(turn);
  }, [turn]);
  const rotate = useAnimatedStyle(() => ({
    transform: [{ rotate: turn.value + "deg" }],
  }));
  return (
    <Animated.View
      accessibilityRole="progressbar"
      testID="spinner"
      style={[{ width: size, height: size, alignSelf: "center" }, rotate]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={9.5}
          stroke={color ?? c.ink}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray="44 16"
        />
      </Svg>
    </Animated.View>
  );
}
