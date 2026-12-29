from pathlib import Path
import sys
base=Path(sys.argv[1])
def patch(file,old,new):
    data=file.read_text()
    if new not in data:
        assert old in data,old
        file.write_text(data.replace(old,new,1))
# Both Android packages use the field professor on its launcher, splash and learning path.
res=base/'res'
patch(res/'values/ic_launcher_background.xml','#FFC83D','#74DFFF')
patch(res/'values/styles.xml','<item name="android:background">@drawable/splash</item>', '''<item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>''')
for mask in ['drawable*/splash.png','mipmap*/ic_launcher*.png']:
    for png in res.glob(mask):
        png.unlink()
(res/'drawable-nodpi').mkdir(exist_ok=True)
(res/'drawable-nodpi/hexa.webp').write_bytes(Path(sys.argv[2]).read_bytes())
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
