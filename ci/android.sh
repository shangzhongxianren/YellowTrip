#!/usr/bin/env bash
set -euo pipefail
cd app/android
export NODE_ENV=production
trap 'echo "::error::Android packaging failed at line $LINENO"' ERR
tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
final="$RUNNER_TEMP/yellow-trip.apk"
if [[ "${1:-}" == verify ]]; then
  echo "Checking APK metadata"
  "$tools/aapt2" dump badging "$final" > "$RUNNER_TEMP/badging.txt"
  pkg=$(grep -m1 '^package:' "$RUNNER_TEMP/badging.txt")
  echo "$pkg"
  if [[ "$pkg" != *"versionCode='$NATIVE_BUILD'"* || "$pkg" != *"versionName='$APP_VERSION'"* ]]; then
    echo "::error::Expected version $APP_VERSION (build $NATIVE_BUILD), see APK metadata above"
    exit 1
  fi
  if [[ -n "${GOOGLE_SERVICES_FILE:-}" ]]; then
    echo "Checking Firebase Android app ID and notification permission"
    firebase_app=$(jq -er --arg id "$APP_IDENTIFIER" '.client[] | select(.client_info.android_client_info.package_name == $id) | .client_info.mobilesdk_app_id' "$GOOGLE_SERVICES_FILE")
    "$tools/aapt2" dump resources "$final" > "$RUNNER_TEMP/apk-resources.txt"
    grep -Fq "$firebase_app" "$RUNNER_TEMP/apk-resources.txt"
    grep -Fq 'android.permission.POST_NOTIFICATIONS' "$RUNNER_TEMP/badging.txt"
  fi
  exit 0
fi

umask 077
store="$RUNNER_TEMP/upload.jks"
trap 'rm -f "$store"' EXIT
printf %s "${ANDROID_KEYSTORE_BASE64:?}" | base64 --decode > "$store"
chmod +x gradlew
architectures=arm64-v8a,armeabi-v7a,x86_64
./gradlew :app:assembleRelease --no-daemon --max-workers=2 -PreactNativeArchitectures="$architectures"
apk=app/build/outputs/apk/release/app-release.apk
echo "Signing release APK using $tools"
"$tools/apksigner" sign --ks "$store" --ks-key-alias "${ANDROID_KEY_ALIAS:?}" \
  --ks-pass env:ANDROID_STORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD \
  --out "$final" "$apk"
"$tools/apksigner" verify --verbose "$final"
entries=$(jar tf "$final" | tr -d '\r')
IFS=, read -ra abis <<< "$architectures"
for abi in "${abis[@]}"; do
  for lib in libappmodules.so libreactnative.so; do
    if ! grep -Fxq "lib/$abi/$lib" <<< "$entries"; then
      echo "::error::APK missing lib/$abi/$lib"
      exit 1
    fi
  done
done
