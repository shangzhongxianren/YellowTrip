import { Gesture } from "react-native-gesture-handler";

// The feed must keep the native touch stream when a drag starts with
// a short sideways motion. Once a Pan activates it cancels that stream.
export function horizontalPager() {
  return Gesture.Pan().activeOffsetX([-32, 32]).failOffsetY([-9, 9]);
}
