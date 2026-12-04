package org.datarobots.capture;

import android.app.Notification;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public final class CaptureService extends NotificationListenerService {
    private static volatile CaptureService current;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private CaptureStore store;
    @Override public void onCreate() {
        super.onCreate(); store = new CaptureStore(this); current = this;
        worker.scheduleWithFixedDelay(this::flush, 2, 20, TimeUnit.SECONDS);
    }
    public static void kick() { CaptureService c = current; if (c != null && !c.worker.isShutdown()) c.worker.execute(c::flush); }
    @Override public void onListenerConnected() { super.onListenerConnected(); kick(); }
    @Override public void onNotificationPosted(StatusBarNotification sbn) { capture(sbn, false); }
    @Override public void onNotificationRemoved(StatusBarNotification sbn) { capture(sbn, true); }

    private void capture(StatusBarNotification sbn, boolean removed) {
        if (sbn == null) return;
        SharedPreferences prefs = getSharedPreferences("capture", MODE_PRIVATE);
        Set<String> allowed = new HashSet<>(Arrays.asList(prefs.getString("packages", MainActivity.DEFAULT_PACKAGES).trim().split("\\s+")));
        Notification n = sbn.getNotification();
        boolean simulated = getPackageName().equals(sbn.getPackageName()) && "switchboard-test".equals(n.getChannelId());
        if (!allowed.contains(sbn.getPackageName()) && !simulated) return;
        final JSONObject data = new JSONObject();
        try {
            Bundle extras = n.extras == null ? Bundle.EMPTY : n.extras;
            String title = text(extras, Notification.EXTRA_TITLE), body = text(extras, Notification.EXTRA_TEXT), big = text(extras, Notification.EXTRA_BIG_TEXT);
            data.put("packageName", sbn.getPackageName()); data.put("notificationKey", sbn.getKey());
            data.put("title", title); data.put("text", body); data.put("bigText", big);
            data.put("postedAt", sbn.getPostTime()); data.put("capturedAt", System.currentTimeMillis());
            data.put("isGroupSummary", (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0);
            data.put("groupKey", sbn.getGroupKey() == null ? "" : sbn.getGroupKey());
            data.put("channelId", n.getChannelId() == null ? "" : n.getChannelId()); data.put("simulated", simulated);
            final boolean isRemoved = removed;
            worker.execute(() -> {
                try {
                    String eventType = isRemoved ? "removed" : (store.knownKey(sbn.getKey()) ? "updated" : "posted");
                    data.put("eventType", eventType);
                    // Capture time is deliberately excluded from the event identity.
                    String signature = sbn.getPackageName() + "|" + sbn.getKey() + "|" + (isRemoved ? "removed" : "upsert") + "|" + sbn.getPostTime() + "|" + title + "|" + body + "|" + big + "|" + data.optBoolean("isGroupSummary");
                    store.add(sha256(signature), sbn.getKey(), data.toString(), data.getLong("capturedAt")); flush();
                } catch (Exception ignored) { status("Capture failed; inspect app storage or restart the collector."); }
            });
        } catch (Exception ignored) { status("Could not read this notification's fields."); }
    }
    private static String text(Bundle b, String key) { CharSequence v = b.getCharSequence(key); return v == null ? "" : v.toString(); }
    private static String sha256(String text) throws Exception {
        byte[] bytes = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
        StringBuilder s = new StringBuilder(); for (byte b : bytes) s.append(String.format(java.util.Locale.ROOT, "%02x", b & 255)); return s.toString();
    }
    private void status(String message) { getSharedPreferences("capture", MODE_PRIVATE).edit().putString("lastStatus", message).apply(); }
    private void flush() {
        SharedPreferences prefs = getSharedPreferences("capture", MODE_PRIVATE);
        String endpoint = prefs.getString("endpoint", ""), token = prefs.getString("token", "");
        if (!MainActivity.localEndpoint(endpoint) || token.length() < 20) return;
        try {
            for (String[] row : store.pending()) {
                HttpURLConnection con = (HttpURLConnection)new URL(endpoint + "/notifications").openConnection();
                try {
                    con.setInstanceFollowRedirects(false); con.setConnectTimeout(5000); con.setReadTimeout(8000);
                    con.setRequestMethod("POST"); con.setRequestProperty("Authorization", "Bearer " + token);
                    con.setRequestProperty("Content-Type", "application/json; charset=utf-8"); con.setDoOutput(true);
                    byte[] body = row[1].getBytes(StandardCharsets.UTF_8); con.setFixedLengthStreamingMode(body.length);
                    try (java.io.OutputStream out = con.getOutputStream()) { out.write(body); }
                    int response = con.getResponseCode();
                    if (response != 200) { status("Bridge returned " + response + "; queued events retained. Check pairing code and bridge allowlist."); return; }
                    store.delivered(row[0]);
                } finally { con.disconnect(); }
            }
            status("Bridge transfer succeeded. Last checked " + new java.util.Date().toString());
        } catch (Exception ignored) { status("Bridge unavailable; queued events retained and will retry."); }
    }
    @Override public void onDestroy() { current = null; worker.shutdownNow(); if (store != null) store.close(); super.onDestroy(); }
}
