#!/usr/bin/env bash
set -euo pipefail

# Always resolve repo root regardless of caller's current directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

echo "=== Yaqeen / يقين (3.4.0) — Capacitor Android Setup ==="

# 1) Ensure Java / Android SDK hints are clear
if ! command -v java >/dev/null 2>&1; then
  echo "WARNING: Java JDK not found in PATH. Install JDK 21 (or Android Studio) before running Gradle release builds."
fi

# 2) Build production web bundle (skip if CI already built dist/) and verify sw-notifications.js parity
if [ "${SKIP_BUILD:-0}" = "1" ] && [ -d "dist" ] && [ -f "dist/index.html" ]; then
  echo "[1/6] Skipping npm run build (SKIP_BUILD=1 and dist/ already exists)..."
else
  echo "[1/6] Building web bundle (dist/)..."
  npm run build
fi

if [ -f "public/sw-notifications.js" ]; then
  if [ -f "dist/sw-notifications.js" ]; then
    cmp -s public/sw-notifications.js dist/sw-notifications.js || cp public/sw-notifications.js dist/sw-notifications.js
  else
    cp public/sw-notifications.js dist/sw-notifications.js
  fi
  echo "      Verified public/sw-notifications.js == dist/sw-notifications.js"
fi

# 3) Install Capacitor 7 packages (matches Java 21 + Android SDK 35) with --legacy-peer-deps
echo "[2/6] Installing Capacitor packages..."
npm install --no-audit --no-fund --legacy-peer-deps \
  @capacitor/core@^7 \
  @capacitor/android@^7 \
  @capacitor/app@^7 \
  @capacitor/local-notifications@^7 \
  @capacitor/push-notifications@^7 \
  @capacitor/status-bar@^7 \
  @capacitor/splash-screen@^7
npm install --no-audit --no-fund --legacy-peer-deps -D \
  @capacitor/cli@^7 \
  @capacitor/assets

# 3.5) Generate capacitor.config.json from capacitor.config.ts to bypass @capacitor/cli requireTS/loadExtConfigTS crash (TS 7 + ESM)
CAP_TS_BACKUP=""
CAP_JSON_CREATED=0
cleanup_cap_config() {
  if [ "${KEEP_CAP_JSON:-0}" != "1" ]; then
    if [ -n "$CAP_TS_BACKUP" ] && [ -f "$CAP_TS_BACKUP" ]; then
      mv "$CAP_TS_BACKUP" capacitor.config.ts
    fi
    if [ "$CAP_JSON_CREATED" = "1" ] && [ -f "capacitor.config.json" ]; then
      rm -f capacitor.config.json
    fi
  fi
}
trap cleanup_cap_config EXIT

if [ -f "capacitor.config.ts" ]; then
  echo "[2.5/6] Generating capacitor.config.json from capacitor.config.ts (bypassing requireTS)..."
  node --input-type=module <<'EOF'
import fs from 'node:fs';
const src = fs.readFileSync('capacitor.config.ts', 'utf8');
const withoutComments = src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|\s)\/\/.*$/gm, '');
const js = withoutComments
  .replace(/import\s+type\s+[^;]+;/g, '')
  .replace(/:\s*CapacitorConfig\b/g, '')
  .replace(/export\s+default\s+config\s*;?/, 'return config;');
const cfg = new Function(js)();
fs.writeFileSync('capacitor.config.json', JSON.stringify(cfg, null, 2) + '\n', 'utf8');
EOF
  CAP_JSON_CREATED=1
  CAP_TS_BACKUP=".capacitor.config.ts.bak"
  mv capacitor.config.ts "$CAP_TS_BACKUP"
fi

# 4) Create native android/ project non-interactively if missing
if [ ! -d "android" ]; then
  echo "[3/6] Creating android/ project via Capacitor..."
  CI=true npx --no-install cap add android
else
  echo "[3/6] android/ already exists — skipping cap add."
fi

if [ -f "android/gradlew" ]; then
  chmod +x android/gradlew
fi

# 5) Copy Yaqeen resources (ic_stat_yaqeen, strings.xml, colors.xml)
echo "[4/6] Merging Yaqeen Android resources..."
mkdir -p android/app/src/main/res/drawable android/app/src/main/res/values
cp android-template/res/drawable/ic_stat_yaqeen.png android/app/src/main/res/drawable/ic_stat_yaqeen.png
cp android-template/res/values/strings.xml android/app/src/main/res/values/strings.xml
cp android-template/res/values/colors.xml android/app/src/main/res/values/colors.xml

# 6) Generate launcher icons & splash screen matching official Yaqeen green (#184534)
echo "[5/6] Generating Android launcher icons and splash screens..."
TEMP_ASSETS_CREATED=0
if [ ! -d "assets" ] && [ -f "public/pwa-512x512.png" ]; then
  mkdir -p assets
  cp public/pwa-512x512.png assets/icon.png
  cp public/pwa-512x512.png assets/icon-only.png
  cp public/pwa-512x512.png assets/splash.png
  TEMP_ASSETS_CREATED=1
fi

npx --no-install @capacitor/assets generate --android --iconBackgroundColor '#184534' --splashBackgroundColor '#184534' || \
  echo "WARNING: @capacitor/assets skipped — default launcher icons kept."

if [ "$TEMP_ASSETS_CREATED" = "1" ]; then
  rm -rf assets
fi

# Re-assert Yaqeen notification icon/strings/colors after asset generator
cp android-template/res/drawable/ic_stat_yaqeen.png android/app/src/main/res/drawable/ic_stat_yaqeen.png
cp android-template/res/values/strings.xml android/app/src/main/res/values/strings.xml
cp android-template/res/values/colors.xml android/app/src/main/res/values/colors.xml
# Keep color/ic_launcher_background defined solely in ic_launcher_background.xml (avoids Gradle duplicate resource error)
cat > android/app/src/main/res/values/ic_launcher_background.xml <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#184534</color>
</resources>
EOF

# 7) Sync web assets & plugins
echo "[6/6] Running npx cap sync android..."
CI=true npx --no-install cap sync android

# Verify Android SDK hint when running in CI with ANDROID_HOME
if [ -n "${ANDROID_HOME:-}" ] && [ ! -f "android/local.properties" ]; then
  printf 'sdk.dir=%s\n' "$ANDROID_HOME" > android/local.properties
fi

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
