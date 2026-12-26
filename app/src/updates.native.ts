import Constants from "expo-constants";
import CodePush from "@revopush/react-native-code-push";
import { NativeModules, Platform } from "react-native";
import { downloadStatus, type Report } from "./ota";

const overlay = NativeModules.TripLaunchOverlay as
  { hold(): Promise<void>; release(): void } | undefined;

export function releaseLaunchOverlay() {
  overlay?.release();
}

let started = false;
export function syncUpdates(report: Report) {
  if (
    started ||
    __DEV__ ||
    !Constants.expoConfig?.extra?.otaEnabled?.[Platform.OS]
  )
    return;
  started = true;
  return synchronize(report);
}

async function synchronize(report: Report) {
  // Navigation has mounted. A new bundle must acknowledge startup for rollback
  // protection, but should not start another network check during the handoff.
  if ((await CodePush.getUpdateMetadata().catch(() => null))?.isFirstRun) {
    await CodePush.notifyAppReady();
    return "applied" as const;
  }
  const status = CodePush.SyncStatus;
  report({ message: "正在检查更新" });
  const result = await CodePush.sync(
    {
      // Stage both kinds first. The launch gate requests the reload only
      // while still visible, even if sync finishes after a network timeout.
      installMode: CodePush.InstallMode.ON_NEXT_RESTART,
      mandatoryInstallMode: CodePush.InstallMode.ON_NEXT_RESTART,
    },
    (phase) => {
      if (phase === status.DOWNLOADING_PACKAGE) report(downloadStatus(0, 0));
      if (phase === status.INSTALLING_UPDATE)
        report({ message: "正在安装更新", phase: "install" });
    },
    ({ receivedBytes, totalBytes }) =>
      report(downloadStatus(receivedBytes, totalBytes)),
  );
  if (result === status.UPDATE_INSTALLED) {
    return async (stillLaunching: () => boolean) => {
      if (overlay) {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        if (!stillLaunching()) return;
        await overlay.hold().catch(() => {});
      }
      if (stillLaunching()) CodePush.restartApp(true);
      else releaseLaunchOverlay();
    };
  } else if (result === status.UP_TO_DATE) {
    report({ message: "已是最新版本" });
  } else {
    report({ message: "继续使用当前版本" });
  }
}
