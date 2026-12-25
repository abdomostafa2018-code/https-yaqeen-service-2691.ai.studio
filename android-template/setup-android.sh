#!/usr/bin/env bash
set -euo pipefail

echo "=== Yaqeen / يقين (3.4.0) — Capacitor Android Setup ==="

# 1) Ensure Java / Android SDK hints are clear
if ! command -v java >/dev/null 2>&1; then
  echo "WARNING: Java JDK not found in PATH. Install JDK 17+ (or Android Studio) before running Gradle release builds."
fi

# 2) Build production web bundle and verify sw-notifications.js parity
echo "[1/6] Building web bundle (dist/)..."
npm run build
if [ -f public/sw-notifications.js ] && [ -f dist/sw-notifications.js ]; then
  cmp -s public/sw-notifications.js dist/sw-notifications.js || cp public/sw-notifications.js dist/sw-notifications.js
  echo "      Verified public/sw-notifications.js == dist/sw-notifications.js"
fi

# 3) Install Capacitor packages locally
echo "[2/6] Installing Capacitor packages..."
npm install @capacitor/core @capacitor/android @capacitor/local-notifications @capacitor/splash-screen
npm install -D @capacitor/cli @capacitor/assets

# 4) Create native android/ project if missing
if [ ! -d "android" ]; then
  echo "[3/6] Creating android/ project via Capacitor..."
  npx cap add android
else
  echo "[3/6] android/ already exists — skipping cap add."
fi

# 5) Copy Yaqeen resources (ic_stat_yaqeen, strings.xml, colors.xml)
echo "[4/6] Merging Yaqeen Android resources..."
mkdir -p android/app/src/main/res/drawable android/app/src/main/res/values
cp android-template/res/drawable/ic_stat_yaqeen.png android/app/src/main/res/drawable/ic_stat_yaqeen.png
cp android-template/res/values/strings.xml android/app/src/main/res/values/strings.xml
cp android-template/res/values/colors.xml android/app/src/main/res/values/colors.xml

# 6) Generate launcher icons & splash screen matching official Yaqeen green (#184534)
echo "[5/6] Generating Android launcher icons and splash screens..."
npx @capacitor/assets generate --android --iconBackgroundColor '#184534' --splashBackgroundColor '#184534' || \
  echo "WARNING: @capacitor/assets failed — copy public/pwa-512x512.png into res/mipmap-* manually."

# 7) Sync web assets & plugins
echo "[6/6] Running npx cap sync android..."
npx cap sync android

echo ""
echo "=== Setup Complete ==="
echo "Next manual step:"
echo "  Merge permissions & <meta-data> from android-template/AndroidManifest.additions.xml"
echo "  into android/app/src/main/AndroidManifest.xml"
echo ""
echo "Release APK / AAB commands:"
echo "  1) Create signing keystore (once, keep it SAFE & private):"
echo "     keytool -genkey -v -keystore yaqeen-release.jks -alias yaqeen -keyalg RSA -keysize 2048 -validity 10000"
echo "  2) Build signed AAB (Google Play):"
echo "     cd android && ./gradlew bundleRelease"
echo "  3) Build release APK:"
echo "     cd android && ./gradlew assembleRelease"
echo "  4) Or open in Android Studio:"
echo "     npx cap open android"
