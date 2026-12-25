#!/usr/bin/env bash
set -euo pipefail
cd app/ios
pod install
umask 077
kc="$RUNNER_TEMP/build.keychain-db"
password=$(openssl rand -hex 24)
p12="$RUNNER_TEMP/sign.p12"
profile="$RUNNER_TEMP/app.mobileprovision"
plist="$RUNNER_TEMP/profile.plist"
trap 'security delete-keychain "$kc" || true; rm -f "$p12" "$profile" "$plist"' EXIT
printf %s "${IOS_P12_BASE64:?}" | base64 -D > "$p12"
printf %s "${IOS_PROFILE_BASE64:?}" | base64 -D > "$profile"
security create-keychain -p "$password" "$kc"
security set-keychain-settings -lut 7200 "$kc"
security unlock-keychain -p "$password" "$kc"
security import "$p12" -P "$IOS_P12_PASSWORD" -A -t cert -f pkcs12 -k "$kc"
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$password" "$kc"
security list-keychains -d user -s "$kc"
security cms -D -i "$profile" > "$plist"
uuid=$(/usr/libexec/PlistBuddy -c 'Print :UUID' "$plist")
export TEAM_ID=$(/usr/libexec/PlistBuddy -c 'Print :TeamIdentifier:0' "$plist")
export PROFILE_NAME=$(/usr/libexec/PlistBuddy -c 'Print :Name' "$plist")
profiles="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
mkdir -p "$profiles"
cp "$profile" "$profiles/$uuid.mobileprovision"
# Apply manual signing to the app only. Pods keep their own build settings.
ruby <<'RUBY'
require 'xcodeproj'
project = Xcodeproj::Project.open('YellowTrip.xcodeproj')
target = project.targets.find { |t| t.name == 'YellowTrip' }
release = target.build_configurations.find { |c| c.name == 'Release' }
release.build_settings.merge!({
  'CODE_SIGN_STYLE' => 'Manual', 'DEVELOPMENT_TEAM' => ENV.fetch('TEAM_ID'),
  'CODE_SIGN_IDENTITY' => 'Apple Distribution',
  'PROVISIONING_PROFILE_SPECIFIER' => ENV.fetch('PROFILE_NAME')
})
project.save
Xcodeproj::Plist.write_to_path({
  'method' => 'release-testing', 'signingStyle' => 'manual', 'teamID' => ENV.fetch('TEAM_ID'),
  'provisioningProfiles' => { ENV.fetch('APP_IDENTIFIER') => ENV.fetch('PROFILE_NAME') }
}, 'ExportOptions.plist')
RUBY
archive="$RUNNER_TEMP/YellowTrip.xcarchive"
xcodebuild -workspace YellowTrip.xcworkspace -scheme YellowTrip -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$archive" archive
info="$archive/Products/Applications/YellowTrip.app/Info.plist"
[[ $(plutil -extract CFBundleVersion raw "$info") == "$NATIVE_BUILD" ]]
[[ $(plutil -extract CFBundleShortVersionString raw "$info") == "$APP_VERSION" ]]
xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist ExportOptions.plist -exportPath "$RUNNER_TEMP/export"
cp "$RUNNER_TEMP"/export/*.ipa "$RUNNER_TEMP/yellow-trip.ipa"
