package org.datarobots.capture;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.net.URI;
import java.util.Locale;

public final class MainActivity extends Activity {
    public static final String DEFAULT_PACKAGES = "com.goldtouch.ynet\ncom.channel2.mobile.ui\ncom.haaretz\ncom.walla\ncom.globalbit.maariv.app\ncom.gaiamobile.channel20\ncom.applicaster.iReshet";
    private EditText endpoint, token, packages;
    private TextView status;

    static boolean localEndpoint(String value) {
        try {
            URI uri = new URI(value);
            String host = uri.getHost();
            if (host == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null) return false;
            if (!"http".equals(uri.getScheme()) && !"https".equals(uri.getScheme())) return false;
            if (!"".equals(uri.getPath()) && !"/".equals(uri.getPath())) return false;
            host = host.toLowerCase(Locale.ROOT);
            if ("localhost".equals(host) || "127.0.0.1".equals(host) || "10.0.2.2".equals(host) || host.endsWith(".local")) return true;
            String[] p = host.split("\\.");
            if (p.length != 4) return false;
            int a = Integer.parseInt(p[0]), b = Integer.parseInt(p[1]);
            for (String n : p) if (Integer.parseInt(n) < 0 || Integer.parseInt(n) > 255) return false;
            return a == 10 || (a == 192 && b == 168) || (a == 172 && b >= 16 && b <= 31);
        } catch (Exception e) { return false; }
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        ScrollView scroll = new ScrollView(this);
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(24 * getResources().getDisplayMetrics().density);
        column.setPadding(pad, pad * 2, pad, pad);
        scroll.addView(column);
        setContentView(scroll);
        TextView heading = new TextView(this);
        heading.setText("DATA ROBOTS\nNews notification capture"); heading.setTextSize(26); column.addView(heading);
        TextView intro = new TextView(this);
        intro.setText("This phone collects only notifications from the package allowlist below. It keeps a local archive and forwards it to your Mac. Enable the news apps' alerts separately. Keep phone and Mac on the same trusted network.");
        intro.setTextSize(17); intro.setPadding(0, 20, 0, 20); column.addView(intro);
        SharedPreferences prefs = getSharedPreferences("capture", MODE_PRIVATE);
        endpoint = input(column, "Mac bridge address", prefs.getString("endpoint", "http://10.0.2.2:8766"), false, false);
        token = input(column, "Bridge pairing code", prefs.getString("token", ""), true, false);
        packages = input(column, "Allowed news-app package names, one per line", prefs.getString("packages", DEFAULT_PACKAGES), false, true);
        button(column, "Save connection and allowlist", view -> {
            String address = endpoint.getText().toString().trim().replaceAll("/+$", "");
            if (!localEndpoint(address)) { toast("Use a local-network Mac address, for example http://192.168.1.10:8766"); return; }
            if (token.getText().toString().trim().length() < 20) { toast("Copy the full pairing code from the Mac bridge terminal."); return; }
            String cleanPackages = packages.getText().toString().trim();
            if (!cleanPackages.matches("[A-Za-z0-9_.\\s]+")) { toast("The allowlist must contain only package names, one per line."); return; }
            prefs.edit().putString("endpoint", address).putString("token", token.getText().toString().trim()).putString("packages", cleanPackages).apply();
            CaptureService.kick(); toast("Saved. Queued captures will retry automatically."); refresh();
        });
        button(column, "Open notification access", view -> startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        button(column, "Send labelled connection test", view -> testNotification());
        button(column, "Retry queued captures", view -> { CaptureService.kick(); refresh(); });
        status = new TextView(this); status.setTextSize(16); status.setPadding(0, 24, 0, 24); column.addView(status);
        TextView note = new TextView(this);
        note.setText("A test notification is explicitly simulated and is never counted as a real publisher push. Android access is broad, but this app filters before saving; apps outside the allowlist are ignored. Removing notification access stops future capture. Captures remain on this phone and Mac until you delete the app/archive. If Android offers an 'Allow restricted settings' option for this installed APK, enable it from the app's information screen before granting notification access.");
        note.setTextSize(15); column.addView(note);
        refresh();
    }

    private EditText input(LinearLayout col, String label, String value, boolean secret, boolean multiline) {
        TextView l = new TextView(this); l.setText(label); l.setTextSize(16); l.setPadding(0, 20, 0, 2); col.addView(l);
        EditText e = new EditText(this); e.setText(value); e.setTextSize(17);
        e.setInputType(secret ? InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD : InputType.TYPE_CLASS_TEXT | (multiline ? InputType.TYPE_TEXT_FLAG_MULTI_LINE : InputType.TYPE_TEXT_VARIATION_URI));
        e.setMinLines(multiline ? 3 : 1); e.setSingleLine(!multiline);
        if (secret) {
            e.setTransformationMethod(android.text.method.PasswordTransformationMethod.getInstance());
            e.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }
        col.addView(e); return e;
    }
    private void button(LinearLayout col, String label, View.OnClickListener handler) {
        Button b = new Button(this); b.setText(label); b.setTextSize(16); b.setAllCaps(false); b.setOnClickListener(handler); col.addView(b);
    }
    private void toast(String value) { Toast.makeText(this, value, Toast.LENGTH_LONG).show(); }
    @Override public void onResume() { super.onResume(); if (status != null) refresh(); }
    private void refresh() {
        String enabled = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        boolean hasAccess = enabled != null && enabled.contains(getPackageName() + "/");
        CaptureStore store = new CaptureStore(this);
        status.setText("Notification access: " + (hasAccess ? "enabled" : "not enabled") + "\n" + store.summary() + "\n" + getSharedPreferences("capture", MODE_PRIVATE).getString("lastStatus", "No bridge transfer yet."));
        store.close();
    }
    private void testNotification() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1); toast("Allow notifications, then press the test button again."); return;
        }
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel("switchboard-test", "Labelled switchboard tests", NotificationManager.IMPORTANCE_DEFAULT));
        manager.notify(1, new Notification.Builder(this, "switchboard-test").setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("בדיקת חיבור — הודעה מדומה")
            .setContentText("זוהי הודעת בדיקה למרכזיית החדשות. זו אינה הודעה מכלי תקשורת.")
            .setAutoCancel(true).build());
        toast("A simulated notification was posted. Grant notification access to capture it.");
    }
}
