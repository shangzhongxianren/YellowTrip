import React from "react";
import Svg, { Path } from "react-native-svg";

export function FullscreenIcon({
  size,
  restore = false,
}: {
  size: number;
  restore?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={restore ? "M14 3v7h7M3 14h7v7" : "M13 3h8v8M3 13v8h8"}
        fill="none"
        stroke="white"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
