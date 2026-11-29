#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
xcodebuild -project FrontPorch.xcodeproj -scheme FrontPorch -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build-simulator \
  CODE_SIGNING_ALLOWED=NO build
APP="$PWD/build-simulator/Build/Products/Debug-iphonesimulator/FrontPorch.app"
test -f "$APP/Info.plist"
if [[ $# -gt 0 ]]; then
  device="$1"
  xcrun simctl bootstatus "$device" -b
  xcrun simctl install "$device" "$APP"
  xcrun simctl launch "$device" com.frontporchrecovery.app
fi
