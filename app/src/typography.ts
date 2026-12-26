// Logical units at 390 pt. The platform applies the user's font scaling once.
// Each tuple is size, line height, weight, tracking.
export const typography = {
  title: [26, 34, "700", -0.55],
  headline: [22, 30, "700", -0.35],
  heading: [19, 27, "700", -0.25],
  card: [15, 21, "700", -0.15],
  lead: [16, 25, "500", -0.1],
  summary: [15, 23, "500", -0.1],
  excerpt: [13, 19, "500", 0],
  body: [16, 26, "400", 0],
  quote: [16, 25, "500", 0],
  review: [15, 23, "400", 0],
  meta: [12, 18, "500", 0.15],
  price: [24, 30, "700", -0.45],
} as const;
export type TextVariant = keyof typeof typography;
