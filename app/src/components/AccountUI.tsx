import React from "react";
import { View } from "react-native";
import { ChevronLeft, Compass, type LucideIcon } from "lucide-react-native";
import Svg, { Path, Circle } from "react-native-svg";
import { useUI, yellow } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { Label, Tap } from "./index";

export function PageHeader({
  title,
  disabled = false,
  action,
}: {
  title: string;
  disabled?: boolean;
  action?: React.ReactNode;
}) {
  const nav = useTripNav(),
    { c } = useUI();
  return (
    <View
      className="flex-row items-center justify-center"
      style={{
        minHeight: 54,
        backgroundColor: c.card,
        paddingHorizontal: action ? 88 : 50,
        paddingVertical: 8,
      }}
    >
      <Tap
        accessibilityLabel="返回"
        disabled={disabled}
        onPress={() => nav.goBack()}
        style={{ position: "absolute", left: 6, padding: 11 }}
      >
        <ChevronLeft size={24} color={c.ink} strokeWidth={1.8} />
      </Tap>
      <Label bold size={19} style={{ textAlign: "center" }}>
        {title}
      </Label>
      {action && (
        <View
          className="flex-row items-center"
          style={{ position: "absolute", right: 10 }}
        >
          {action}
        </View>
      )}
    </View>
  );
}
export function AccentIcon({ icon: Glyph }: { icon: LucideIcon }) {
  const { c } = useUI();
  return (
    <View
      className="items-center justify-center"
      style={{ width: 38, height: 36 }}
    >
      <View
        style={{
          position: "absolute",
          right: 0,
          bottom: 3,
          width: 19,
          height: 19,
          borderRadius: 10,
          backgroundColor: c.iconSpot,
        }}
      />
      <View style={{ zIndex: 1 }}>
        <Glyph color={c.ink} size={26} strokeWidth={1.7} />
      </View>
    </View>
  );
}
export function EmptyState({
  text,
  icon: Glyph = Compass,
}: {
  text: string;
  icon?: LucideIcon;
}) {
  const { c } = useUI();
  return (
    <View
      className="items-center"
      style={{ paddingVertical: 36, paddingHorizontal: 18, gap: 12 }}
    >
      <View
        className="items-center justify-center"
        style={{ width: 144, height: 62 }}
      >
        <Svg width={144} height={62} style={{ position: "absolute" }}>
          <Path
            d="M6 41 C36 8 45 60 20 47 S50 20 75 37 S107 59 136 18"
            stroke={c.sub}
            strokeOpacity={0.55}
            strokeDasharray="3 5"
            strokeWidth={1.3}
            fill="none"
          />
          <Circle cx={136} cy={18} r={3.5} fill={yellow} />
          <Circle cx={72} cy={31} r={30} fill={c.card} />
          <Circle cx={83} cy={23} r={11} fill={c.iconSpot} />
        </Svg>
        <View style={{ zIndex: 1 }}>
          <Glyph color={c.ink} size={32} strokeWidth={1.45} />
        </View>
      </View>
      <Label muted style={{ textAlign: "center" }}>
        {text}
      </Label>
    </View>
  );
}
