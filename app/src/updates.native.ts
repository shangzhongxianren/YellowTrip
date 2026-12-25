import Constants from "expo-constants";
import CodePush from "@revopush/react-native-code-push";
import { Platform } from "react-native";

let started = false;
export function syncUpdates() {
  if (
    started ||
    __DEV__ ||
    !Constants.expoConfig?.extra?.otaEnabled?.[Platform.OS]
  )
    return;
  started = true;
  // sync acknowledges a successful launch. Apply even mandatory updates on next startup.
  void CodePush.sync({
    installMode: CodePush.InstallMode.ON_NEXT_RESTART,
    mandatoryInstallMode: CodePush.InstallMode.ON_NEXT_RESTART,
  }).catch(() => console.warn("Revopush 同步失败，继续使用当前版本"));
}
