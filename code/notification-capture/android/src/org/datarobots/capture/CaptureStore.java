package org.datarobots.capture;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.util.ArrayList;
import java.util.List;

final class CaptureStore extends SQLiteOpenHelper {
    CaptureStore(Context context) { super(context, "notifications.db", null, 1); }
    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE events (event_id TEXT PRIMARY KEY, notification_key TEXT NOT NULL, payload TEXT NOT NULL, delivered INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)");
        db.execSQL("CREATE INDEX pending ON events(delivered,created_at)");
        db.execSQL("CREATE INDEX notification_keys ON events(notification_key)");
    }
    @Override public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) { throw new IllegalStateException("No schema upgrade path defined."); }
    boolean knownKey(String key) {
        try (Cursor c = getReadableDatabase().rawQuery("SELECT 1 FROM events WHERE notification_key=? LIMIT 1", new String[]{key})) { return c.moveToFirst(); }
    }
    void add(String id, String key, String payload, long now) {
        ContentValues values = new ContentValues(); values.put("event_id", id); values.put("notification_key", key); values.put("payload", payload); values.put("created_at", now);
        getWritableDatabase().insertWithOnConflict("events", null, values, SQLiteDatabase.CONFLICT_IGNORE);
    }
    List<String[]> pending() {
        List<String[]> result = new ArrayList<>();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT event_id,payload FROM events WHERE delivered=0 ORDER BY created_at LIMIT 100", null)) {
            while (c.moveToNext()) result.add(new String[]{c.getString(0), c.getString(1)});
        } return result;
    }
    void delivered(String id) { ContentValues v = new ContentValues(); v.put("delivered", 1); getWritableDatabase().update("events", v, "event_id=?", new String[]{id}); }
    String summary() {
        try (Cursor c = getReadableDatabase().rawQuery("SELECT COUNT(*),COALESCE(SUM(CASE WHEN delivered=0 THEN 1 ELSE 0 END),0) FROM events", null)) {
            c.moveToFirst(); return "Archived events: " + c.getInt(0) + " · awaiting transfer: " + c.getInt(1);
        }
    }
}
