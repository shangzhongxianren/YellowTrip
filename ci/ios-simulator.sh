#!/usr/bin/env bash
set -euo pipefail
cd app/ios
export NODE_ENV=production
pod install
derived="$RUNNER_TEMP/SimulatorBuild"
xcodebuild -quiet -workspace YellowTrip.xcworkspace -scheme YellowTrip \
  -configuration Release -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$derived" ARCHS="$(uname -m)" CODE_SIGNING_ALLOWED=NO build
app="$derived/Build/Products/Release-iphonesimulator/YellowTrip.app"
test -s "$app/main.jsbundle"
test "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")" = "$APP_IDENTIFIER"
ditto -c -k --keepParent "$app" "$RUNNER_TEMP/YellowTrip.app.zip"
echo "iOS Simulator only ($(uname -m)) · 30 days · No device IPA or Revopush baseline" >> "$GITHUB_STEP_SUMMARY"
