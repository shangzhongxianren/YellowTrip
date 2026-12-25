#!/usr/bin/env bash
set -euo pipefail
cd app/android
export NODE_ENV=production
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
umask 077
store="$RUNNER_TEMP/upload.jks"
trap 'rm -f "$store"' EXIT
printf %s "${ANDROID_KEYSTORE_BASE64:?}" | base64 --decode > "$store"
chmod +x gradlew
./gradlew :app:assembleRelease --no-daemon --max-workers=2 -PreactNativeArchitectures=arm64-v8a,armeabi-v7a \
  "-Pandroid.injected.signing.store.file=$store" \
  "-Pandroid.injected.signing.store.password=${ANDROID_STORE_PASSWORD:?}" \
  "-Pandroid.injected.signing.key.alias=${ANDROID_KEY_ALIAS:?}" \
  "-Pandroid.injected.signing.key.password=${ANDROID_KEY_PASSWORD:?}"
apk=app/build/outputs/apk/release/app-release.apk
tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
cert=$("$tools/apksigner" verify --print-certs "$apk" | awk '/Signer #1 certificate SHA-256 digest:/ {print $NF}')
expected=$(keytool -exportcert -keystore "$store" -alias "$ANDROID_KEY_ALIAS" -storepass:env ANDROID_STORE_PASSWORD | sha256sum | cut -d' ' -f1)
[[ "$cert" == "$expected" ]]
[[ $(apkanalyzer manifest version-code "$apk") == "$NATIVE_BUILD" ]]
[[ $(apkanalyzer manifest version-name "$apk") == "$APP_VERSION" ]]
cp "$apk" "$RUNNER_TEMP/yellow-trip.apk"
