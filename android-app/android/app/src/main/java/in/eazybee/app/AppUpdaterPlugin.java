package in.eazybee.app;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;

/**
 * Private app updates: downloads the APK over HTTPS, verifies its SHA-256 and its signing certificate against the
 * installed app, then hands it to the Android package installer. Android always asks the user to confirm the install;
 * this plugin never installs silently.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url"), want = call.getString("sha256", "").toLowerCase();
        if (url == null || !url.startsWith("https://") || want.length() != 64) { call.reject("Invalid update details"); return; }
        new Thread(() -> {
            File dir = new File(getContext().getCacheDir(), "updates");
            dir.mkdirs();
            for (File old : dir.listFiles()) old.delete();
            File out = new File(dir, "eazybee-update.apk");
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                if (c.getResponseCode() != 200) throw new Exception("Server answered " + c.getResponseCode());
                long total = c.getContentLengthLong(), done = 0, lastSent = 0;
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                try (InputStream in = c.getInputStream(); FileOutputStream fo = new FileOutputStream(out)) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) {
                        fo.write(buf, 0, n); md.update(buf, 0, n); done += n;
                        if (done - lastSent > 262144 || done == total) { lastSent = done; JSObject p = new JSObject(); p.put("done", done); p.put("total", total); notifyListeners("progress", p); }
                    }
                }
                StringBuilder hex = new StringBuilder();
                for (byte b : md.digest()) hex.append(String.format("%02x", b));
                if (!hex.toString().equals(want)) { out.delete(); throw new Exception("Checksum mismatch: the download is damaged or not genuine"); }
                if (!sameSigner(out)) { out.delete(); throw new Exception("The update is not signed by EazyBee"); }
                JSObject r = new JSObject(); r.put("path", out.getAbsolutePath()); r.put("sha256", hex.toString());
                call.resolve(r);
            } catch (Exception e) {
                out.delete();
                call.reject(e.getMessage());
            } finally { if (c != null) c.disconnect(); }
        }).start();
    }

    private boolean sameSigner(File apk) throws Exception {
        PackageManager pm = getContext().getPackageManager();
        int flag = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo mine = pm.getPackageInfo(getContext().getPackageName(), flag);
        PackageInfo theirs = pm.getPackageArchiveInfo(apk.getAbsolutePath(), flag);
        if (theirs == null || !getContext().getPackageName().equals(theirs.packageName)) return false;
        Signature[] a = Build.VERSION.SDK_INT >= 28 ? mine.signingInfo.getApkContentsSigners() : mine.signatures;
        Signature[] b = Build.VERSION.SDK_INT >= 28 && theirs.signingInfo != null ? theirs.signingInfo.getApkContentsSigners() : theirs.signatures;
        return a != null && b != null && a.length > 0 && Arrays.equals(a[0].toByteArray(), b[0].toByteArray());
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject r = new JSObject();
        r.put("allowed", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(r);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 26) {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void install(PluginCall call) {
        File f = new File(call.getString("path", ""));
        File dir = new File(getContext().getCacheDir(), "updates");
        if (!f.exists() || !f.getParentFile().equals(dir)) { call.reject("Update file not found"); return; }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }
}
