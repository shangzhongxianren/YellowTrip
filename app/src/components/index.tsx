import React from "react";
import {
  View,
  Text,
  Pressable,
  type PressableProps,
  type TextStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SvgXml } from "react-native-svg";
import { Image } from "expo-image";
import Animated, { FadeOut } from "react-native-reanimated";
import { Skeleton } from "./Skeleton";
import { Spinner } from "./Spinner";
export { Spinner };
import { artwork } from "../artwork";
import { typography, type TextVariant } from "../typography";
import { useUI } from "../hooks/useUI";

export const yellow = "#FDD803",
  red = "#F0444B";
export function Label({
  children,
  size = 14,
  variant,
  bold = false,
  muted = false,
  color,
  lines,
  style,
}: {
  children: React.ReactNode;
  variant?: TextVariant;
  size?: number;
  bold?: boolean;
  muted?: boolean;
  color?: string;
  lines?: number;
  style?: StyleProp<TextStyle>;
}) {
  const { c, dark, size: adapt } = useUI();
  const preset = variant && typography[variant];
  const fontSize = adapt(preset?.[0] ?? size);
  const secondary =
    variant === "lead" || variant === "excerpt" || variant === "summary";
  const ink = secondary ? (dark ? "#DFE1E6" : "#383B42") : c.ink;
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize,
          lineHeight: preset ? adapt(preset[1]) : Math.round(fontSize * 1.42),
          fontWeight: bold ? "700" : (preset?.[2] ?? "400"),
          letterSpacing: preset?.[3],
          fontVariant: variant === "price" ? ["tabular-nums"] : undefined,
          color: color ?? (muted ? c.sub : ink),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export type IconName = keyof typeof artwork extends infer K
  ? K extends `icons/${infer Name}`
    ? Name
    : never
  : never;
export function Icon({
  name,
  size = 22,
  color,
  fill,
}: {
  name: IconName;
  size?: number;
  color?: string;
  fill?: string;
}) {
  const { c } = useUI();
  const xml = artwork[`icons/${name}`]
    .replace('stroke="#17191D"', 'stroke="' + (color ?? c.ink) + '"')
    .replace('fill="none"', 'fill="' + (fill ?? "none") + '"');
  return <SvgXml xml={xml} width={size} height={size} />;
}
type TapProps = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};
export function Tap({ style, disabled, children, ...props }: TapProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        style,
        {
          opacity: props.accessibilityState?.busy
            ? 1
            : disabled
              ? 0.55
              : pressed
                ? 0.65
                : 1,
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
type Common = {
  onPress: () => void;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
};
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
}: { label: string; variant?: "primary" | "secondary" | "text" } & Common) {
  const { c, size: adapt } = useUI(),
    primary = variant === "primary",
    font = { sm: 12, md: 14, lg: 16 }[size];
  const ink = primary ? "#121316" : c.ink;
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      <View
        className="rounded-full items-center justify-center"
        style={{
          minHeight: size === "lg" ? adapt(52) : adapt(font * 2 + 6),
          flexDirection: "row",
          gap: 8,
          paddingVertical: 4,
          paddingHorizontal: adapt(font + 3),
          backgroundColor: primary
            ? yellow
            : variant === "text"
              ? "transparent"
              : c.soft,
        }}
      >
        {loading && <Spinner color={ink} />}
        {(!loading || size === "lg") && (
          <Label color={ink} size={font} bold>
            {label}
          </Label>
        )}
      </View>
    </Tap>
  );
}
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  selected = false,
  disabled = false,
  loading = false,
  size = "md",
  caption,
}: {
  icon: IconName;
  accessibilityLabel: string;
  selected?: boolean;
  caption?: string;
} & Common) {
  const { c, size: adapt } = useUI();
  const accent = icon === "heart" ? red : yellow;
  return (
    <Tap
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        selected,
        disabled: disabled || loading,
        busy: loading,
      }}
      disabled={disabled || loading}
      onPress={onPress}
      className="flex-row items-center justify-center gap-1"
      style={{ minWidth: 44, minHeight: 44 }}
    >
      {loading ? (
        <Spinner color={c.ink} />
      ) : (
        <Icon
          name={icon}
          size={adapt({ sm: 16, md: 22, lg: 25 }[size])}
          color={selected ? accent : size === "sm" ? c.sub : c.ink}
          fill={selected ? accent : "none"}
        />
      )}
      {caption !== undefined && (
        <Label muted={size === "sm"} size={size === "sm" ? 12 : 13}>
          {caption}
        </Label>
      )}
    </Tap>
  );
}
function RemotePhoto({
  uri,
  onRatio,
  reveal,
}: {
  uri: string;
  reveal?: boolean;
  onRatio?: (ratio: number) => void;
}) {
  const [state, set] = React.useState<"pending" | "ready" | "failed">(
    "pending",
  );
  return (
    <View style={{ width: "100%", height: "100%" }}>
      {state === "pending" && !reveal && (
        <Skeleton
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            borderRadius: 0,
          }}
        />
      )}
      {state === "failed" ? (
        <View className="flex-1 items-center justify-center">
          <Label muted size={12}>
            图片暂不可用
          </Label>
        </View>
      ) : (
        <Image
          source={{ uri }}
          recyclingKey={uri}
          cachePolicy="memory-disk"
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          onLoad={({ source }) => {
            if (source.width && source.height)
              onRatio?.(source.height / source.width);
          }}
          onDisplay={() => set("ready")}
          onError={() => set("failed")}
        />
      )}
      {reveal && state === "pending" && (
        <Animated.View
          pointerEvents="none"
          className="absolute inset-0"
          exiting={FadeOut.duration(150)}
        >
          <Skeleton
            immediate
            style={{ width: "100%", height: "100%", borderRadius: 0 }}
          />
        </Animated.View>
      )}
    </View>
  );
}
// A single cached local atlas supplies the nine design fixtures.
export function Photo({
  uri,
  ratio = 1,
  onRatio,
  reveal,
}: {
  uri: string;
  reveal?: boolean;
  ratio?: number;
  onRatio?: (ratio: number) => void;
}) {
  const tile = /^https:\/\/mock\.yellowtrip\.example\/photos\/([0-8])$/.exec(
    uri,
  );
  if (!tile)
    return (
      <RemotePhoto key={uri} uri={uri} onRatio={onRatio} reveal={reveal} />
    );
  const id = Number(tile[1]);
  const scale = Math.max(1, ratio) * 1.018;
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <Image
        source={require("../../photos.png")}
        contentFit="fill"
        transition={0}
        style={{
          position: "absolute",
          width: `${300 * scale}%`,
          height: `${(300 * scale) / ratio}%`,
          left: `${50 - ((id % 3) + 0.5) * 100 * scale}%`,
          top: `${50 - ((Math.floor(id / 3) + 0.5) * 100 * scale) / ratio}%`,
        }}
      />
    </View>
  );
}
export function OfficialBadge({ compact = false }: { compact?: boolean } = {}) {
  const { size } = useUI();
  return (
    <View
      accessibilityLabel="官方"
      className="flex-row items-center self-start"
      style={{
        backgroundColor: "#FFE6A0",
        paddingHorizontal: compact ? 4 : 6,
        paddingVertical: compact ? 0 : 1,
        borderRadius: 6,
        gap: compact ? 2 : 3,
      }}
    >
      <SvgXml
        width={size(compact ? 11 : 13)}
        height={size(compact ? 11 : 13)}
        xml={
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#975100"><path d="M2 7l5.8 4.1L12 4l4.2 7.1L22 7l-2.3 10H4.3z"/><rect x="4.5" y="18.5" width="15" height="2.3" rx="1.1"/><circle cx="2" cy="6.2" r="1.7"/><circle cx="12" cy="3.4" r="1.8"/><circle cx="22" cy="6.2" r="1.7"/><path fill="#FFE6A0" d="M12 10l2 2.5-2 2.5-2-2.5z"/></svg>'
        }
      />
      <Label bold size={compact ? 10 : 11} color="#7A4000">
        官方
      </Label>
    </View>
  );
}
export function Portrait({
  uri,
  name,
  size,
}: {
  uri: string | null;
  name: string;
  size: number;
}) {
  return uri ? (
    <Avatar uri={uri} size={size} />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: "#FFE9AC",
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Label bold color="#674324" size={Math.round(size * 0.42)}>
        {Array.from(name.trim())[0] ?? "旅"}
      </Label>
    </View>
  );
}
export function Avatar({
  uri,
  size = 24,
}: {
  uri: string | null;
  size?: number;
}) {
  return (
    <View
      className="overflow-hidden rounded-full"
      style={{ width: size, height: size }}
    >
      {uri ? <Photo uri={uri} /> : <Icon name="user" size={size} />}
    </View>
  );
}
export function ListEnd({ label = "暂无更多" }: { label?: string }) {
  const { c } = useUI();
  return (
    <View className="flex-row items-center justify-center gap-3 py-6">
      <View style={{ width: 36, height: 1, backgroundColor: c.line }} />
      <Label size={13} muted>
        {label}
      </Label>
      <View style={{ width: 36, height: 1, backgroundColor: c.line }} />
    </View>
  );
}
