import type { ConfigContext } from "expo/config";
import { withMainApplication, type ConfigPlugin } from "expo/config-plugins";

// Plugin 1.0.1 adds another super.onCreate() after the template's existing call.
const fixRevopushOnCreate: ConfigPlugin = (config) =>
  withMainApplication(config, (mod) => {
    mod.modResults.contents = mod.modResults.contents.replace(
      /(super\.onCreate\(\)\s*\/\/ @generated begin @revopush\/main-application-kt-oncreate[^\n]*\n)\s*super\.onCreate\(\)/,
      "$1",
    );
    return mod;
  });

// Empty keys keep local builds offline. Android autolinking still requires the string resource.
export default ({ config }: ConfigContext) => {
  const production = process.env.EXPO_PUBLIC_APP_ENV === "production";
  const ios = (
    production
      ? process.env.REVOPUSH_IOS_PRODUCTION_KEY
      : (process.env.REVOPUSH_IOS_STAGING_KEY ?? process.env.REVOPUSH_IOS_KEY)
  )?.trim();
  const android = (
    production
      ? process.env.REVOPUSH_ANDROID_PRODUCTION_KEY
      : (process.env.REVOPUSH_ANDROID_STAGING_KEY ??
        process.env.REVOPUSH_ANDROID_KEY)
  )?.trim();
  const identifier = process.env.APP_IDENTIFIER || "com.yellowtrip.app";
  const native = (key?: string) => ({
    CodePushDeploymentKey: key || "DISABLED",
    CodePushServerUrl: "https://api.revopush.org",
  });
  return {
    ...config,
    name: "Yellow Trip",
    slug: "yellow-trip",
    scheme: "yellowtrip",
    version: require("./package.json").version,
    icon: "./assets/icon.png",
    newArchEnabled: true,
    userInterfaceStyle: "automatic",
    ios: {
      bundleIdentifier: identifier,
      supportsTablet: false,
      buildNumber: process.env.NATIVE_BUILD || "1",
    },
    android: {
      package: identifier,
      googleServicesFile: process.env.GOOGLE_SERVICES_FILE,
      versionCode: Number(process.env.NATIVE_BUILD || 1),
    },
    extra: {
      fcmEnabled: Boolean(process.env.GOOGLE_SERVICES_FILE),
      otaEnabled: { ios: Boolean(ios), android: Boolean(android) },
    },
    plugins: [
      "expo-secure-store",
      "expo-notifications",
      [
        "expo-image-picker",
        {
          photosPermission: "用于选择评价照片。",
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      [
        "expo-location",
        { locationWhenInUsePermission: "用于显示附近的文章和到目的地的距离。" },
      ],
      fixRevopushOnCreate,
      "./native/withLaunchOverlay.cjs",
      ["expo-build-properties", { ios: { deploymentTarget: "15.5" } }],
      [
        "expo-splash-screen",
        {
          backgroundColor: "#FFFFFF",
          image: "./assets/mark.png",
          imageWidth: 96,
          dark: { backgroundColor: "#1B1D21", image: "./assets/mark.png" },
        },
      ],
      [
        "@revopush/expo-code-push-plugin",
        { ios: native(ios), android: native(android) },
      ],
    ],
  };
};
