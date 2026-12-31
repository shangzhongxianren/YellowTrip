import { Platform } from "react-native";

// Use the system CJK serif for display text without downloading a font at launch.
export const displayFamily = Platform.select({
  ios: "Songti SC",
  web: '"Songti SC", "Noto Serif CJK SC", SimSun, serif',
  default: "serif",
});

export const displayStyle = {
  fontFamily: displayFamily,
  ...(Platform.OS === "web" ? { textWrap: "balance" } : {}),
};

// Logical units at 390 pt. The platform applies the user's font scaling once.
// Each tuple is size, line height, weight, tracking.
export const typography = {
  title: [31, 42, "700", 0.3],
  headline: [26, 36, "700", 0.3],
  heading: [21, 30, "700", 0.35],
  card: [17, 24, "700", 0],
  lead: [18, 29, "500", 0.25],
  summary: [16, 26, "400", 0.2],
  excerpt: [14, 21, "400", 0.15],
  body: [17, 30, "400", 0.35],
  quote: [18, 30, "500", 0.35],
  review: [16, 26, "400", 0.2],
  meta: [13, 19, "500", 0.2],
  price: [28, 36, "800", -0.4],
} as const;
export type TextVariant = keyof typeof typography;
