import React from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import { Button, Label, Tap, yellow } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import { locate, usePosition } from "../../../location";

function MapIllustration() {
  const { dark, size } = useUI();
  const ink = "#292B32";
  return (
    <Svg
      width={size(232)}
      height={size(158)}
      viewBox="0 0 232 158"
      accessible={false}
    >
      <Ellipse
        cx="116"
        cy="137"
        rx="93"
        ry="10"
        fill={dark ? "#252830" : "#E2E5EA"}
      />
      <Circle cx="116" cy="74" r="67" fill={dark ? "#292C32" : "#FFF3BC"} />
      <G
        stroke={ink}
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path
          d="M25 54h46c0-5-4-9-10-9a13 13 0 0 0-25-3c-7-1-11 4-11 12Z"
          fill="white"
        />
        <Path
          d="M161 69h43c0-5-3-8-9-9a11 11 0 0 0-21-3c-8-1-13 4-13 12Z"
          fill="white"
        />
        <Path
          d="M40 80 89 69l54 12 48-11 21 59-61 13-65-13-66 11Z"
          fill="#FFFDF7"
        />
        <Path d="M89 69l54 12 8 61-65-13Z" fill="#E3E8ED" stroke="none" />
        <Path
          d="M42 83 81 74 56 101 34 105ZM154 83l34-9 8 23-20 5ZM28 128l31-6 12 7-46 7Z"
          fill="#A6D8AD"
          stroke="none"
        />
        <Path
          d="M88 103 142 91l3 18-57 11ZM154 114l46-10 4 11-48 11Z"
          fill="#9DD8F8"
          stroke="none"
        />
        <Path d="M89 70l-3 59m57-47 8 59" fill="none" strokeWidth={1.8} />
        <Path
          d="M48 116q5-20 29-14c14 4 16 16 32 11 9-3 6-10 18-11"
          strokeDasharray="4 6"
          fill="none"
        />
        <Circle cx="48" cy="116" r="5" fill={yellow} />
        <Ellipse
          cx="128"
          cy="100"
          rx="15"
          ry="4"
          fill={ink}
          opacity={0.15}
          stroke="none"
        />
        <Path
          d="M128 99C121 90 94 63 94 44a34 34 0 0 1 68 0c0 19-27 46-34 55Z"
          fill={yellow}
          strokeWidth={3}
        />
        <Path
          d="M128 97c7-15 28-37 28-56q0-14-10-24 14 10 14 27c0 16-21 40-32 53Z"
          fill="#FFB938"
          stroke="none"
        />
        <Circle cx="128" cy="44" r="14" fill="white" strokeWidth={3} />
        <Path
          d="M103 39q2-11 12-16"
          stroke="white"
          strokeWidth={4}
          fill="none"
        />
        <Path
          d="M187 18q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12ZM72 12q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z"
          fill={yellow}
          strokeWidth={1.8}
        />
      </G>
    </Svg>
  );
}

async function openSettings(services: boolean) {
  try {
    if (services && Platform.OS === "android")
      await Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS");
    else await Linking.openSettings();
  } catch {
    Alert.alert(
      "无法打开设置",
      services
        ? "请在系统设置中开启定位服务。"
        : "请在系统设置中找到 Yellow Trip，允许使用位置信息。",
    );
  }
}

function locationPrompt(
  status: ReturnType<typeof usePosition.getState>["status"],
  canAsk: boolean,
) {
  if (status === "loading")
    return {
      title: "正在获取位置",
      hint: "正在查找你附近的精彩内容",
      label: "定位中…",
    };
  if (status === "disabled")
    return {
      title: "定位服务已关闭",
      hint:
        Platform.OS === "ios"
          ? "请在「设置 → 隐私与安全性」中开启定位服务"
          : "请开启系统定位服务，返回后将自动重试",
      label: "前往定位设置",
    };
  if (!canAsk)
    return {
      title: "需要定位权限",
      hint: "请允许 Yellow Trip 使用位置，返回后将自动重试",
      label: "前往 App 权限设置",
    };
  if (status === "failed")
    return {
      title: "暂时无法获取位置",
      hint: "请移至信号较好的地方，再试一次",
      label: "重新获取定位",
    };
  return {
    title: "开启定位，探索附近",
    hint: "允许使用位置后，就能看到附近的好去处",
    label: "重新获取定位",
  };
}

export function NearbyLocation({ onBack }: { onBack: () => void }) {
  const { status, canAsk } = usePosition();
  const { height } = useUI();
  const loading = status === "loading";
  const services = status === "disabled";
  const { title, hint, label } = locationPrompt(status, canAsk);
  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.min(74, height * 0.08) },
      ]}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <MapIllustration />
      <Label bold size={21} style={styles.title}>
        {title}
      </Label>
      <Label muted size={14} style={styles.hint}>
        {hint}
      </Label>
      <View style={styles.actions}>
        <Button
          size="lg"
          label={label}
          loading={loading}
          onPress={() => {
            if (services || !canAsk) void openSettings(services);
            else void locate(true);
          }}
        />
        <Tap onPress={onBack} style={styles.back}>
          <Label muted size={14}>
            返回城市推荐
          </Label>
        </Tap>
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 24,
    paddingHorizontal: 26,
  },
  title: { marginTop: 18, textAlign: "center" },
  hint: { marginTop: 8, textAlign: "center", maxWidth: 290 },
  actions: { marginTop: 28, width: "100%", maxWidth: 300, gap: 6 },
  back: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
