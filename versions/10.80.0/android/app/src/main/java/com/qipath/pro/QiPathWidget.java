package com.qipath.pro;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * QiPath home-screen widget. The app works out seven days ahead (QPWidgetData in www/js/widget.js) and hands the JSON over
 * through the QPWidget plugin; this class only picks today and the current two-hour period by the phone's clock and lays
 * them out. The clock and date are TextClocks, so they tick by themselves. A one-off alarm at each odd hour (when the
 * two-hour period turns) and at midnight redraws the rest.
 */
public class QiPathWidget extends AppWidgetProvider {
    static final String PREFS = "qipath_widget";
    static final String ACTION_PREV = "com.qipath.pro.widget.PREV";
    static final String ACTION_NEXT = "com.qipath.pro.widget.NEXT";
    static final String ACTION_TICK = "com.qipath.pro.widget.TICK";
    private static final String[] BRANCH = {"子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"};
    private static final int[][] HOUR_IDS = {
        {R.id.w_h1, R.id.w_h1_seat, R.id.w_h1_script},
        {R.id.w_h2, R.id.w_h2_seat, R.id.w_h2_script},
        {R.id.w_h3, R.id.w_h3_seat, R.id.w_h3_script}};
    private static final int[] DAY_IDS = {R.id.w_d1, R.id.w_d2, R.id.w_d3, R.id.w_d4};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) render(ctx, mgr, id);
        scheduleTick(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (ACTION_PREV.equals(a) || ACTION_NEXT.equals(a)) {
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            int n = purposeCount(p);
            int i = p.getInt("purpose", 0) + (ACTION_NEXT.equals(a) ? 1 : -1);
            p.edit().putInt("purpose", ((i % n) + n) % n).apply();
            refreshAll(ctx);
        } else if (ACTION_TICK.equals(a) || Intent.ACTION_DATE_CHANGED.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            refreshAll(ctx);
        }
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(broadcast(ctx, ACTION_TICK, 90));
    }

    /** Redraw every placed widget; called by the plugin when the app hands over new data. */
    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, QiPathWidget.class));
        for (int id : ids) render(ctx, mgr, id);
        if (ids.length > 0) scheduleTick(ctx);
    }

    static int count(Context ctx) {
        return AppWidgetManager.getInstance(ctx).getAppWidgetIds(new ComponentName(ctx, QiPathWidget.class)).length;
    }

    private static int purposeCount(SharedPreferences p) {
        try { return Math.max(1, new JSONObject(p.getString("data", "{}")).getJSONArray("purposes").length()); }
        catch (Exception e) { return 1; }
    }

    private static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    }

    private static PendingIntent broadcast(Context ctx, String action, int code) {
        Intent i = new Intent(ctx, QiPathWidget.class).setAction(action);
        return PendingIntent.getBroadcast(ctx, code, i, flags());
    }

    private static PendingIntent link(Context ctx, String uri, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(uri), ctx, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, code, i, flags());
    }

    /** The next odd hour (when the two-hour period turns) or midnight, whichever comes first. */
    private static void scheduleTick(Context ctx) {
        Calendar c = Calendar.getInstance();
        c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 5); c.set(Calendar.MILLISECOND, 0);
        c.add(Calendar.HOUR_OF_DAY, 1);
        while (c.get(Calendar.HOUR_OF_DAY) % 2 == 0 && c.get(Calendar.HOUR_OF_DAY) != 0) c.add(Calendar.HOUR_OF_DAY, 1);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.set(AlarmManager.RTC, c.getTimeInMillis(), broadcast(ctx, ACTION_TICK, 90));
    }

    private static String iso(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static String stars(int n) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < 5; i++) b.append(i < n ? "★" : "☆");
        return b.toString();
    }

    private static String join(JSONArray a, int max) {
        StringBuilder b = new StringBuilder();
        if (a == null) return "";
        for (int i = 0; i < a.length() && i < max; i++) { if (i > 0) b.append(", "); b.append(a.optString(i)); }
        return b.toString();
    }

    private static String shichen(int h) {
        int b = ((h + 1) / 2) % 12;
        int s = (b * 2 + 23) % 24;
        return BRANCH[b] + "時 " + String.format(Locale.US, "%02d:00–%02d:59", s, (s + 1) % 24);
    }

    /** The two-hour slot index (0 = 01:00 丑 … 11 = 23:00 子) of an hour, and whether it belongs to the previous date (00:xx). */
    private static int slotOf(int h) { return h == 0 ? 11 : ((h - 1) / 2) % 12; }

    static void render(Context ctx, AppWidgetManager mgr, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_qipath);
        v.setOnClickPendingIntent(R.id.w_time, link(ctx, "qipath://day", 10));
        v.setOnClickPendingIntent(R.id.w_prev, broadcast(ctx, ACTION_PREV, 11));
        v.setOnClickPendingIntent(R.id.w_next, broadcast(ctx, ACTION_NEXT, 12));
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Calendar now = Calendar.getInstance();
        int hour = now.get(Calendar.HOUR_OF_DAY);
        v.setTextViewText(R.id.w_lunar, shichen(hour));
        try {
            JSONObject data = new JSONObject(p.getString("data", "{}"));
            JSONArray days = data.optJSONArray("days");
            String today = iso(now);
            int ti = -1;
            for (int i = 0; days != null && i < days.length(); i++) if (today.equals(days.getJSONObject(i).optString("date"))) { ti = i; break; }
            if (ti < 0) { empty(ctx, v, days == null ? "Open QiPath Pro once to load your days." : "Open QiPath Pro to refresh — the saved days have run out."); mgr.updateAppWidget(id, v); return; }
            JSONObject d = days.getJSONObject(ti);

            v.setTextViewText(R.id.w_lunar, d.optString("lunarYear") + " " + d.optString("lunar") + " · " + shichen(hour));
            v.setTextViewText(R.id.w_pillars, d.optString("yearPillar") + "年 " + d.optString("monthPillar") + "月 " + d.optString("pillar") + "日 · " + d.optString("mansion") + "宿");
            v.setTextViewText(R.id.w_rating, stars(d.optInt("stars")) + "  " + d.optString("verdict") + " · " + d.optString("officer") + " " + d.optString("officerEn")
                + " · " + d.optString("duty") + (d.optBoolean("yellow") ? " 黃道" : " 黑道"));
            v.setTextViewText(R.id.w_good, "Good: " + join(d.optJSONArray("good"), 3));
            v.setTextViewText(R.id.w_avoid, "Avoid: " + join(d.optJSONArray("avoid"), 3));
            String you = d.optString("clashYou");
            v.setTextViewText(R.id.w_clash, "Clashes " + d.optString("clashZodiac") + " (" + d.optString("clash") + ")" + (you.length() > 0 ? " — " + you + ": keep to routine" : "")
                + (d.optString("wealthDir").length() > 0 ? " · Wealth " + d.optString("wealthDir") : ""));
            v.setTextColor(R.id.w_clash, you.length() > 0 ? Color.parseColor("#E08A7A") : Color.parseColor("#9C8F7C"));
            v.setOnClickPendingIntent(R.id.w_today, link(ctx, "qipath://day?d=" + today, 13));

            for (int k = 0; k < 4; k++) {
                int di = ti + 1 + k;
                if (days != null && di < days.length()) {
                    JSONObject x = days.getJSONObject(di);
                    v.setTextViewText(DAY_IDS[k], x.optString("wd") + " " + x.optInt("day") + "\n" + stars(x.optInt("stars")).substring(0, Math.max(1, x.optInt("stars")))
                        + "\n" + x.optString("officer") + " " + x.optString("verdict"));
                    v.setTextColor(DAY_IDS[k], x.optString("clashYou").length() > 0 || "Avoid".equals(x.optString("verdict")) ? Color.parseColor("#E08A7A")
                        : "Best".equals(x.optString("verdict")) ? Color.parseColor("#E9C877") : Color.parseColor("#F2E8D5"));
                    v.setOnClickPendingIntent(DAY_IDS[k], link(ctx, "qipath://day?d=" + x.optString("date"), 20 + k));
                } else v.setTextViewText(DAY_IDS[k], "—");
            }

            JSONObject best = d.optJSONObject("best");
            if (best != null) {
                v.setTextViewText(R.id.w_struct, "Best structure " + best.optString("range") + " · back to " + best.optString("dir") + " · " + best.optString("form") + "  ›");
                v.setOnClickPendingIntent(R.id.w_struct, link(ctx, "qipath://manifest?d=" + today + "&h=" + best.optInt("h") + "&p=" + best.optInt("num") + "&f=" + best.optString("fid"), 14));
            } else {
                v.setTextViewText(R.id.w_struct, "No strong structure today  ›");
                v.setOnClickPendingIntent(R.id.w_struct, link(ctx, "qipath://structures", 14));
            }

            // The chosen purpose: the current period first, then the best two still ahead today (or tomorrow).
            JSONArray purposes = data.getJSONArray("purposes");
            int pi = Math.min(p.getInt("purpose", 0), purposes.length() - 1);
            JSONObject pur = purposes.getJSONObject(pi);
            String pid = pur.optString("id"), act = pur.optString("act");
            v.setTextViewText(R.id.w_purpose, pur.optString("label") + " " + pur.optString("cn"));

            List<Object[]> picks = new ArrayList<>();   // { date, hourObj, purposeObj, label }
            int cur = slotOf(hour);
            JSONObject curDay = hour == 0 && ti > 0 ? days.getJSONObject(ti - 1) : d;
            JSONObject curH = curDay.getJSONArray("hours").getJSONObject(cur);
            picks.add(new Object[]{curDay.optString("date"), curH, curH.optJSONObject("p") == null ? null : curH.getJSONObject("p").optJSONObject(pid), "Now"});
            List<Object[]> ahead = new ArrayList<>();
            for (int di = ti; di <= ti + 1 && days != null && di < days.length(); di++) {
                JSONObject dd = days.getJSONObject(di);
                JSONArray hs = dd.getJSONArray("hours");
                for (int s = 0; s < hs.length(); s++) {
                    if (di == ti && s <= cur && hour != 0) continue;
                    if (ahead.size() > 0 && di > ti && s > 6) break;
                    JSONObject h = hs.getJSONObject(s), pp = h.optJSONObject("p") == null ? null : h.getJSONObject("p").optJSONObject(pid);
                    if (pp != null && h.optBoolean("ok")) ahead.add(new Object[]{dd.optString("date"), h, pp, di == ti ? "Today" : dd.optString("wd")});
                }
            }
            Collections.sort(ahead, new Comparator<Object[]>() {
                @Override public int compare(Object[] a, Object[] b) {
                    return Double.compare(((JSONObject) b[2]).optDouble("score"), ((JSONObject) a[2]).optDouble("score"));
                }
            });
            for (int k = 0; k < 2 && k < ahead.size(); k++) picks.add(ahead.get(k));

            for (int r = 0; r < 3; r++) {
                int[] ids = HOUR_IDS[r];
                if (r >= picks.size()) { v.setTextViewText(ids[0], r == 0 ? "" : "No better hour ahead"); hide(v, ids); continue; }
                Object[] pk = picks.get(r);
                JSONObject h = (JSONObject) pk[1], pp = (JSONObject) pk[2];
                String when = pk[3] + " " + h.optString("branch") + " " + h.optString("range");
                if (pp == null) {
                    String w = h.optString("warn");
                    v.setTextViewText(ids[0], when + "\nNo clean seat this hour" + (w.length() > 0 ? " — " + w : ""));
                    v.setTextColor(ids[0], Color.parseColor("#9C8F7C"));
                    v.setViewVisibility(ids[1], android.view.View.VISIBLE);
                    v.setViewVisibility(ids[2], android.view.View.GONE);
                    v.setOnClickPendingIntent(ids[1], link(ctx, "qipath://exec?d=" + pk[0] + "&h=" + h.optInt("h") + "&a=" + act, 30 + r * 2));
                    continue;
                }
                v.setTextColor(ids[0], Color.parseColor("#F2E8D5"));
                v.setTextViewText(ids[0], when + "\nBack to " + pp.optString("dir") + " · " + pp.optString("door")
                    + (pp.optString("form").length() > 0 ? " · " + pp.optString("form") : ""));
                v.setViewVisibility(ids[1], android.view.View.VISIBLE);
                v.setViewVisibility(ids[2], android.view.View.VISIBLE);
                v.setOnClickPendingIntent(ids[1], link(ctx, "qipath://exec?d=" + pk[0] + "&h=" + h.optInt("h") + "&a=" + act, 30 + r * 2));
                v.setOnClickPendingIntent(ids[2], link(ctx, "qipath://manifest?d=" + pk[0] + "&h=" + h.optInt("h") + "&p=" + pp.optInt("num") + "&f=" + pp.optString("fid"), 31 + r * 2));
            }
            v.setTextViewText(R.id.w_foot, data.optString("name") + " · updated " + data.optString("built") + " · open QiPath to refresh");
            v.setOnClickPendingIntent(R.id.w_foot, link(ctx, "qipath://structures", 15));
        } catch (Exception e) {
            empty(ctx, v, "Open QiPath Pro to load your days.");
        }
        mgr.updateAppWidget(id, v);
    }

    private static void hide(RemoteViews v, int[] ids) {
        v.setViewVisibility(ids[1], android.view.View.GONE);
        v.setViewVisibility(ids[2], android.view.View.GONE);
    }

    private static void empty(Context ctx, RemoteViews v, String msg) {
        v.setTextViewText(R.id.w_rating, msg);
        v.setTextViewText(R.id.w_good, "");
        v.setTextViewText(R.id.w_avoid, "");
        v.setTextViewText(R.id.w_clash, "");
        v.setTextViewText(R.id.w_struct, "");
        v.setTextViewText(R.id.w_purpose, "");
        for (int[] ids : HOUR_IDS) { v.setTextViewText(ids[0], ""); hide(v, ids); }
        for (int id : DAY_IDS) v.setTextViewText(id, "");
        v.setOnClickPendingIntent(R.id.w_root, link(ctx, "qipath://structures", 16));
    }
}
