#!/usr/bin/env bash
# Adapt an isolated copy of the Android shell. No release keys or cloud configuration.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run science
ROOT=$PWD
STAGE=$(mktemp -d "$ROOT/dist/science-build.XXXXXX")
trap 'rm -rf "$STAGE"' EXIT
[ -d android-app/node_modules/@capacitor/app ] || npm ci --prefix android-app --no-audit --no-fund
cp android-app/{capacitor.config.json,package.json} "$STAGE/"
sed -i.bak 's/#FFC83D/#33BADC/g' "$STAGE/capacitor.config.json"
ln -s "$ROOT/android-app/node_modules" "$STAGE/node_modules"
cp -R dist/science "$STAGE/www"
(cd android-app; tar --exclude='build' --exclude='.gradle' --exclude='local.properties' --exclude='assets/public' -cf - android) | (cd "$STAGE" && tar -xf -)
cd "$STAGE"
./node_modules/.bin/cap sync android
cd android
cp "$ROOT/scripts/ScienceVoicePlugin.java" app/src/main/java/in/eazybee/app/
python3 - <<'PY'
from pathlib import Path
import re
def patch(path,old,new):
    p=Path(path)
    text=p.read_text()
    assert old in text,old
    p.write_text(text.replace(old,new))
patch('app/build.gradle','applicationIdSuffix ".dev"','applicationIdSuffix ".science"')
patch('app/src/debug/res/values/strings.xml','EazyBee Dev','EazyBee Science')
base=Path('app/src/main')
file=base/'AndroidManifest.xml'
s=re.sub(r'<intent-filter>\s*<action android:name="android.intent.action.VIEW" />.*?</intent-filter>','',file.read_text(),flags=re.S)
s=re.sub(r'\s*<uses-permission [^>]+/>','',s)
s=s.replace('<application', """<queries>
      <intent><action android:name="android.speech.action.RECOGNIZE_SPEECH" /></intent>
      <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <application""",1)
file.write_text(s.replace('android:allowBackup="true"','android:allowBackup="false"').replace('android:screenOrientation="portrait"',''))
patch(base/'java/in/eazybee/app/MainActivity.java','registerPlugin(AppUpdaterPlugin.class);','registerPlugin(ScienceVoicePlugin.class);')
(base/'java/in/eazybee/app/AppUpdaterPlugin.java').unlink()
# The preview uses the field professor on its launcher, splash and learning path.
res=base/'res'
patch(res/'values/ic_launcher_background.xml','#FFC83D','#74DFFF')
patch(res/'values/styles.xml','<item name="android:background">@drawable/splash</item>', '''<item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>''')
for mask in ['drawable*/splash.png','mipmap*/ic_launcher*.png']:
    for png in res.glob(mask):
        png.unlink()
(res/'drawable-nodpi').mkdir(exist_ok=True)
(res/'drawable-nodpi/hexa.webp').write_bytes(Path('../www/art/welcome-still.webp').read_bytes())
(res/'drawable/splash.xml').write_text('''<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
 <item android:drawable="@color/ic_launcher_background"/>
 <item android:gravity="center" android:width="162dp" android:height="144dp" android:drawable="@drawable/hexa"/>
</layer-list>''')
icons=res/'mipmap'
icons.mkdir(exist_ok=True)
(icons/'ic_launcher_foreground.xml').write_text('''<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/hexa" android:inset="18%"/>''')
for key in ['ic_launcher','ic_launcher_round']:
    (icons/(key+'.xml')).write_text('''<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
 <item android:drawable="@color/ic_launcher_background"/>
 <item android:drawable="@drawable/hexa"/>
</layer-list>''')
PY
unset EB_KEYSTORE EB_KEYSTORE_PASSWORD EB_KEY_ALIAS
./gradlew --no-daemon --console=plain -PebVersionName=science-preview7 -PebVersionCode=7 :app:assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk "$ROOT/dist/EazyBee-Science.apk"
