import React from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Button, Label, Tap } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import { locate, usePosition } from "../../../location";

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
  const { height, size } = useUI();
  const loading = status === "loading";
  const services = status === "disabled";
  const { title, hint, label } = locationPrompt(status, canAsk);
  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.min(42, height * 0.045) },
      ]}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <View style={styles.message}>
        <Image
          source={require("../../../../assets/nearby-map.png")}
          contentFit="contain"
          transition={0}
          accessible={false}
          style={{ width: size(168), height: size(112) }}
        />
        <Label bold size={20} style={styles.title}>
          {title}
        </Label>
        <Label muted size={14} style={styles.hint}>
          {hint}
        </Label>
      </View>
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

    alignItems: "center",
    paddingTop: 24,
    paddingHorizontal: 26,
  },
  message: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  title: { marginTop: 20, textAlign: "center" },
  hint: { marginTop: 8, textAlign: "center", maxWidth: 290 },
  actions: { marginTop: 32, width: "100%", maxWidth: 300, gap: 6 },
  back: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
