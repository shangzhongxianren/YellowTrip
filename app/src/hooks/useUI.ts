import { useCallback } from "react";
import { useColorScheme, useWindowDimensions } from "react-native";
import { useTrip } from "../store";
export const yellow = "#FFDA26";
export const onYellow = "#191B20";
const light = {
  page: "#FFFFFF",
  feed: "#F3F4F6",
  masonry: "#FAFBFC",
  card: "#FFFFFF",
  ink: "#191B20",
  body: "#383D46",
  sub: "#636972",
  soft: "#F4F5F7",
  line: "#E9EBEE",
  gold: "#805005",
  honey: "#FFF2C2",
  sage: "#E4F0E7",
  leaf: "#386351",
  blush: "#FBE7DD",
  rose: "#914737",
  danger: "#B03146",
  shadow: "0 3px 10px rgba(20, 26, 38, 0.05)",
  lift: "0 -3px 14px rgba(20, 26, 38, 0.05)",
  glow: "0 3px 8px rgba(195, 139, 0, 0.19)",
};
const night: typeof light = {
  page: "#161512",
  feed: "#161512",
  masonry: "#161512",
  card: "#211F1B",
  ink: "#FFF9ED",
  body: "#EAE3D7",
  sub: "#C7BEAF",
  soft: "#302D27",
  line: "#433F36",
  gold: "#FFDC77",
  honey: "#45381C",
  sage: "#223C32",
  leaf: "#A7DBC1",
  blush: "#46302B",
  rose: "#FFC2AC",
  danger: "#FF9BA7",
  shadow: "0 3px 10px rgba(0, 0, 0, 0.21)",
  lift: "0 -3px 14px rgba(0, 0, 0, 0.18)",
  glow: "0 2px 7px rgba(0, 0, 0, 0.24)",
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
