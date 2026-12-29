#!/usr/bin/env bash
# Builds the signed EazyBee release APK. Needs Node 22+, JDK 21, Android SDK (ANDROID_HOME).
# Environment (never commit these): SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, EB_KEYSTORE, EB_KEY_ALIAS, EB_KEYSTORE_PASSWORD
# Optional: EB_VERSION_CODE (default 3), EB_VERSION_NAME (default 2.0.0)
# Team test build:  bash scripts/build-apk.sh dev   → dist/EazyBee-dev.apk ("EazyBee Dev", no release key needed)
set -euo pipefail
MODE=${1:-release}
cd "$(dirname "$0")/.."
ROOT=$(pwd); APP=$ROOT/android-app; WWW=$APP/www
VC=${EB_VERSION_CODE:-3}; VN=${EB_VERSION_NAME:-2.0.0}
: "${SUPABASE_URL:?}"; : "${SUPABASE_PUBLISHABLE_KEY:?}"
if [ "$MODE" = release ]; then : "${EB_KEYSTORE:?}"; : "${EB_KEYSTORE_PASSWORD:?}"; else unset EB_KEYSTORE; VC=1; VN="dev-$(date +%Y%m%d)"; fi
case "$SUPABASE_PUBLISHABLE_KEY" in sb_secret_*|*service_role*) echo "Refusing: that is a secret key"; exit 1;; esac
export ANDROID_HOME=${ANDROID_HOME:-/opt/android}; export ANDROID_SDK_ROOT=$ANDROID_HOME
rm -rf "$WWW" && mkdir -p "$WWW"
cp -r public/. "$WWW/" && rm -rf "$WWW/config.js" "$WWW/audio" "$WWW/science"
node scripts/android-science.mjs
printf "export const CONFIG = { supabaseUrl: '%s', supabaseKey: '%s', versionCode: %s, versionName: '%s', audioBase: 'cloud', channel: '%s' };\n" "$SUPABASE_URL" "$SUPABASE_PUBLISHABLE_KEY" "$VC" "$VN" "$MODE" > "$WWW/config.js"
# one bundled script instead of ~27 modules fetched import by import (boots ~40 ms sooner; config.js above is inlined)
npx esbuild "$WWW/app.js" --bundle --format=esm --minify --target=es2020 --outfile="$WWW/app.js" --allow-overwrite --log-level=warning
# Live narration uses the authenticated edge function. No private access key or audio bundle.
mkdir -p "$WWW/audio"
printf '[]' > "$WWW/audio/index.json"
cd "$APP"
[ -d node_modules/@capacitor/app ] || npm install --no-audit --no-fund
npx cap sync android
MAN=android/app/src/main/AndroidManifest.xml
sed -i '/android:usesCleartextTraffic="true"/d' $MAN
for P in RECORD_AUDIO MODIFY_AUDIO_SETTINGS VIBRATE REQUEST_INSTALL_PACKAGES; do
  grep -q "android.permission.$P" $MAN || sed -i "s|<uses-permission android:name=\"android.permission.INTERNET\" />|<uses-permission android:name=\"android.permission.INTERNET\" />\n    <uses-permission android:name=\"android.permission.$P\" />|" $MAN
done
grep -q 'android:screenOrientation' $MAN || sed -i 's|android:name=".MainActivity"|android:name=".MainActivity"\n            android:screenOrientation="portrait"|' $MAN
grep -q 'android:scheme="in.eazybee.app"' $MAN || sed -i 's|</activity>|    <intent-filter>\n                <action android:name="android.intent.action.VIEW" />\n                <category android:name="android.intent.category.DEFAULT" />\n                <category android:name="android.intent.category.BROWSABLE" />\n                <data android:scheme="in.eazybee.app" android:host="auth" />\n            </intent-filter>\n        </activity>|' $MAN
python3 "$ROOT/scripts/android-science-brand.py" android/app/src/main www/science/art/welcome-still.webp
G=android/app/build.gradle
grep -q 'signingConfigs' $G || python3 - "$G" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
s=s.replace("    buildTypes {\n        release {\n", "    signingConfigs {\n        release {\n            storeFile file(System.getenv('EB_KEYSTORE'))\n            storePassword System.getenv('EB_KEYSTORE_PASSWORD')\n            keyAlias System.getenv('EB_KEY_ALIAS') ?: 'eazybee'\n            keyPassword System.getenv('EB_KEYSTORE_PASSWORD')\n        }\n    }\n    buildTypes {\n        release {\n            signingConfig signingConfigs.release\n", 1)
open(p,'w').write(s)
PY
cd android
TASK=$([ "$MODE" = release ] && echo assembleRelease || echo assembleDebug)
for a in 1 2 3; do ./gradlew --no-daemon -q -PebVersionCode=$VC -PebVersionName=$VN $TASK && break || { if [ "$a" = 3 ]; then exit 1; fi; echo "retry $a"; sleep 20; }; done
OUT="$ROOT/dist/EazyBee-$([ "$MODE" = release ] && echo "$VN" || echo dev).apk"; mkdir -p "$ROOT/dist"
if [ "$MODE" != release ]; then cp app/build/outputs/apk/debug/app-debug.apk "$OUT"; ls -la "$OUT"; echo "Dev build: install it next to the real app (EazyBee Dev)."; exit 0; fi
ls -la app/build/outputs/apk/release/
cp app/build/outputs/apk/release/app-release.apk "$OUT"
BT="$ANDROID_HOME/build-tools/36.0.0"; [ -x "$BT/apksigner" ] || BT=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)
echo "verifying with $BT/apksigner"
CERTS=$("$BT/apksigner" verify --print-certs "$OUT" 2>&1) || { echo "$CERTS"; echo "APK signature check failed"; exit 1; }
echo "$CERTS" | grep -E "certificate (DN|SHA-256)" || echo "$CERTS"
EXPECTED=efa2cfaa57bee576022c59affdea0fe036328eb48c8fca6105ed73683fb4d263
echo "$CERTS" | grep -Fx "Signer #1 certificate SHA-256 digest: $EXPECTED" >/dev/null || { echo 'Unexpected production signing identity'; exit 1; }
"$BT/aapt" dump badging "$OUT" > "$OUT.badging"
grep -F "package: name='in.eazybee.app' versionCode='$VC' versionName='$VN'" "$OUT.badging"
if grep -q 'application-debuggable' "$OUT.badging"; then echo 'Refusing a debuggable release'; exit 1; fi
node "$ROOT/scripts/check-android.mjs" "$OUT" "$VC" "$VN"
sha256sum "$OUT"; ls -la "$OUT"
