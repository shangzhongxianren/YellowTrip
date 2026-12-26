import { useCallback } from "react";
import { useColorScheme, useWindowDimensions } from "react-native";
import { useTrip } from "../store";
const light = {
  page: "#F3F4F6",
  card: "#fff",
  ink: "#17191D",
  sub: "#616670",
  soft: "#F5F6F8",
  line: "#E9EBEE",
  gold: "#935900",
};
const night = {
  page: "#0D0E11",
  card: "#1B1D21",
  ink: "#F8F8FA",
  sub: "#C2C4CB",
  soft: "#292C32",
  line: "#373A40",
  gold: "#FDD803",
};
export function useUI() {
  const theme = useTrip((s) => s.theme),
    system = useColorScheme();
  const dark = (theme === "system" ? system : theme) === "dark";
  const dimensions = useWindowDimensions();
  const width = Math.min(dimensions.width, 480);
  const scale = Math.min(1.11, Math.max(0.92, width / 390));
  const size = useCallback((n: number) => Math.round(n * scale), [scale]);
  return {
    c: dark ? night : light,
    dark,
    width,
    height: dimensions.height,
    size,
    fontScale: dimensions.fontScale,
  };
}
