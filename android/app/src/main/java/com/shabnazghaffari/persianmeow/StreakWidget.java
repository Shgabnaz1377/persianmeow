package com.shabnazghaffari.persianmeow;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.util.HashMap;
import java.util.Map;
import java.util.TimeZone;
import org.json.JSONObject;

/**
 * Home-screen widget: streak, today's XP against the daily goal, and the word of the day.
 * The app writes the numbers (WidgetBridgePlugin); the widget only reads them. Small (2x1): streak and XP.
 * Larger (2x2 and up): the word of the day too. Tapping opens the app.
 */
public class StreakWidget extends AppWidgetProvider {

    static final String PREFS = "widget";
    static final String KEY = "snapshot";

    /** Save a snapshot from the app and redraw every placed widget. */
    static void save(Context ctx, String json) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, StreakWidget.class))) render(ctx, m, id);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) render(ctx, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle options) {
        render(ctx, m, id);
    }

    /** Local day number, the same as dayNumber() in src/lib/srs.ts. */
    static long dayOf(long ms) {
        return Math.floorDiv(ms + TimeZone.getDefault().getOffset(ms), 86400000L);
    }

    static void render(Context ctx, AppWidgetManager m, int id) {
        JSONObject s;
        try {
            String raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
            s = raw == null ? new JSONObject() : new JSONObject(raw);
        } catch (Exception e) {
            s = new JSONObject();
        }
        RemoteViews small = build(ctx, R.layout.widget_small, s);
        RemoteViews full = build(ctx, R.layout.widget_full, s);
        RemoteViews views;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Map<SizeF, RemoteViews> sizes = new HashMap<>();
            sizes.put(new SizeF(100f, 40f), small);
            sizes.put(new SizeF(100f, 100f), full);
            views = new RemoteViews(sizes);
        } else {
            int h = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
            views = h < 100 ? small : full;
        }
        m.updateAppWidget(id, views);
    }

    static RemoteViews build(Context ctx, int layout, JSONObject s) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout);
        long today = dayOf(System.currentTimeMillis());
        long day = dayOf(s.optLong("updated", 0));
        int xp = s.optInt("xpToday", 0);
        int streak = s.optInt("streak", 0);
        // A snapshot from an earlier day: no XP yet today, and the streak is gone once a whole day was missed.
        if (day != today) {
            long lastActive = xp > 0 ? day : day - 1;
            if (today - lastActive > 1) streak = 0;
            xp = 0;
        }
        int goal = Math.max(1, s.optInt("goal", 20));
        JSONObject labels = s.optJSONObject("labels");
        if (labels == null) labels = new JSONObject();

        v.setTextViewText(R.id.widget_streak, "🔥 " + streak);
        v.setTextViewText(R.id.widget_streak_label, labels.optString("streak", ctx.getString(R.string.widget_streak)));
        v.setTextViewText(R.id.widget_xp, xp + " / " + goal);
        v.setTextViewText(R.id.widget_xp_label, labels.optString("xp", ctx.getString(R.string.widget_xp)));
        v.setProgressBar(R.id.widget_progress, goal, Math.min(xp, goal), false);

        if (layout == R.layout.widget_full) {
            String word = s.optString("word", "");
            String tr = s.optString("finglish", "");
            String meaning = s.optString("meaning", "");
            v.setTextViewText(R.id.widget_word_label, labels.optString("word", ctx.getString(R.string.widget_word)));
            v.setTextViewText(R.id.widget_word, word.isEmpty() ? ctx.getString(R.string.widget_empty) : word);
            v.setTextViewText(R.id.widget_finglish, tr);
            v.setViewVisibility(R.id.widget_finglish, tr.isEmpty() ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.widget_meaning, meaning);
            v.setViewVisibility(R.id.widget_meaning, meaning.isEmpty() ? View.GONE : View.VISIBLE);
        }

        Intent open = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent tap = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_root, tap);
        return v;
    }
}
