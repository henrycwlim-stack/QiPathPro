package com.qipath.pro;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * The scrolling part of the QiPath widget. A widget can only scroll a list, so everything below the clock is a list of
 * sections: today, the next four days, your elements and animals, the day's best structure, the purpose picker, three hours
 * for the purpose, and the footer. It scrolls only when the widget is too short to show it all. Taps carry a qipath:// link
 * that WidgetActionActivity opens (or, for the purpose arrows, acts on without opening the app).
 */
public class WidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) { return new Factory(getApplicationContext()); }

    static class Factory implements RemoteViewsFactory {
        private final Context ctx;
        private QiPathWidget.Model m;
        private final List<String> rows = new ArrayList<>();
        private final List<Object[]> picks = new ArrayList<>();
        private String act = "", purposeLabel = "";

        Factory(Context c) { ctx = c; }

        @Override public void onCreate() { }
        @Override public void onDestroy() { }
        @Override public int getViewTypeCount() { return 6; }
        @Override public long getItemId(int position) { return position; }
        @Override public boolean hasStableIds() { return false; }
        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getCount() { return rows.size(); }

        @Override
        public void onDataSetChanged() {
            rows.clear();
            picks.clear();
            m = QiPathWidget.model(ctx);
            if (m.ti < 0 || m.th == null) return;
            try {
                SharedPreferences p = ctx.getSharedPreferences(QiPathWidget.PREFS, Context.MODE_PRIVATE);
                JSONArray purposes = m.data.getJSONArray("purposes");
                JSONObject pur = purposes.getJSONObject(Math.max(0, Math.min(p.getInt("purpose", 0), purposes.length() - 1)));
                String pid = pur.optString("id");
                act = pur.optString("act");
                purposeLabel = pur.optString("label") + " " + pur.optString("cn");
                // The current period first, then the best two still ahead today (or early tomorrow).
                int cur = QiPathWidget.slotOf(m.hour);
                JSONObject curDay = m.hour == 0 && m.ti > 0 ? m.days.getJSONObject(m.ti - 1) : m.d;
                JSONObject curH = curDay.getJSONArray("hours").getJSONObject(cur);
                picks.add(new Object[]{curDay.optString("date"), curH, curH.optJSONObject("p") == null ? null : curH.getJSONObject("p").optJSONObject(pid), "Now"});
                List<Object[]> ahead = new ArrayList<>();
                for (int di = m.ti; di <= m.ti + 1 && di < m.days.length(); di++) {
                    JSONObject dd = m.days.getJSONObject(di);
                    JSONArray hs = dd.getJSONArray("hours");
                    for (int s = 0; s < hs.length(); s++) {
                        if (di == m.ti && s <= cur && m.hour != 0) continue;
                        if (ahead.size() > 0 && di > m.ti && s > 6) break;
                        JSONObject h = hs.getJSONObject(s), pp = h.optJSONObject("p") == null ? null : h.getJSONObject("p").optJSONObject(pid);
                        if (pp != null && h.optBoolean("ok")) ahead.add(new Object[]{dd.optString("date"), h, pp, di == m.ti ? "Today" : dd.optString("wd")});
                    }
                }
                Collections.sort(ahead, new Comparator<Object[]>() {
                    @Override public int compare(Object[] a, Object[] b) {
                        return Double.compare(((JSONObject) b[2]).optDouble("score"), ((JSONObject) a[2]).optDouble("score"));
                    }
                });
                for (int k = 0; k < 2 && k < ahead.size(); k++) picks.add(ahead.get(k));
            } catch (Exception e) { /* the sections that need it fall back below */ }
            rows.add("top");
            rows.add("boost");
            rows.add("struct");
            rows.add("purpose");
            for (int k = 0; k < Math.max(1, picks.size()); k++) rows.add("hour" + k);
            rows.add("foot");
        }

        private static Intent fill(String uri) { return new Intent().setData(Uri.parse(uri)); }

        @Override
        public RemoteViews getViewAt(int position) {
            String r = position < rows.size() ? rows.get(position) : "foot";
            QiPathWidget.Theme th = m.th;
            int cellBg = th.light ? R.drawable.widget_cell_light : R.drawable.widget_cell, btnBg = th.light ? R.drawable.widget_btn_light : R.drawable.widget_btn;
            try {
                JSONObject d = m.d, data = m.data;
                if ("top".equals(r)) {
                    RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_top);
                    v.setTextColor(R.id.w_affirm, th.accent);
                    v.setTextViewText(R.id.w_affirm, "“" + d.optString("affirm") + "”");
                    v.setInt(R.id.w_today, "setBackgroundResource", cellBg);
                    v.setTextColor(R.id.w_rating, th.ink);
                    v.setTextViewText(R.id.w_rating, QiPathWidget.stars(d.optInt("stars")) + "  " + QiPathWidget.gentle(d.optString("verdict")) + " · " + d.optString("officer") + " "
                        + d.optString("officerEn") + " · " + d.optString("duty") + (d.optBoolean("yellow") ? " 黃道" : " 黑道"));
                    String sp = d.optString("specialLine");
                    v.setTextViewText(R.id.w_special, sp);
                    v.setViewVisibility(R.id.w_special, sp.length() > 0 ? android.view.View.VISIBLE : android.view.View.GONE);
                    v.setTextColor(R.id.w_special, "good".equals(d.optString("specialTone")) ? th.good : "mixed".equals(d.optString("specialTone")) ? th.accent : th.bad);
                    String sl = d.optString("starLine");
                    v.setTextViewText(R.id.w_stars, sl.length() > 0 ? "✦ " + sl : "");
                    v.setViewVisibility(R.id.w_stars, sl.length() > 0 ? android.view.View.VISIBLE : android.view.View.GONE);
                    v.setTextColor(R.id.w_stars, th.accent);
                    v.setTextColor(R.id.w_good, th.good);
                    v.setTextViewText(R.id.w_good, "Favours  " + QiPathWidget.join(d.optJSONArray("good"), 3));
                    v.setTextColor(R.id.w_avoid, th.bad);
                    v.setTextViewText(R.id.w_avoid, "Hold off  " + QiPathWidget.join(d.optJSONArray("avoid"), 2));
                    String you = d.optString("clashYou");
                    v.setTextViewText(R.id.w_clash, (you.length() > 0 ? "Clashes " + you + " — keep it calm and routine" : "A quiet day for " + d.optString("clashZodiac") + " (" + d.optString("clash") + ")")
                        + (d.optString("wealthDir").length() > 0 ? " · Wealth " + d.optString("wealthDir") : ""));
                    v.setTextColor(R.id.w_clash, you.length() > 0 ? th.bad : th.ink2);
                    v.setOnClickFillInIntent(R.id.w_today, fill("qipath://day?d=" + m.today));
                    for (int k = 0; k < 4; k++) {
                        int di = m.ti + 1 + k, id = QiPathWidget.DAY_IDS[k];
                        v.setInt(id, "setBackgroundResource", cellBg);
                        if (di < m.days.length()) {
                            JSONObject x = m.days.getJSONObject(di);
                            v.setTextViewText(id, x.optString("wd") + " " + x.optInt("day") + "\n" + QiPathWidget.stars(x.optInt("stars")).substring(0, Math.max(1, x.optInt("stars")))
                                + "\n" + x.optString("officer") + " " + QiPathWidget.gentle(x.optString("verdict"))
                                + ("good".equals(x.optString("specialTone")) ? " ★" : x.optString("specialTone").length() > 0 ? " ⚠" : ""));
                            v.setTextColor(id, x.optString("clashYou").length() > 0 || "Avoid".equals(x.optString("verdict")) || "bad".equals(x.optString("specialTone")) ? th.bad
                                : "Best".equals(x.optString("verdict")) ? th.accent : th.ink);
                            v.setOnClickFillInIntent(id, fill("qipath://day?d=" + x.optString("date")));
                        } else v.setTextViewText(id, "—");
                    }
                    return v;
                }
                if ("boost".equals(r)) {
                    RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_boost);
                    JSONObject theme = data.optJSONObject("theme"), cj = data.optJSONObject("colours");
                    JSONArray names = theme == null ? null : theme.optJSONArray("names"), roles = cj == null ? null : cj.optJSONArray("roles");
                    v.setTextColor(R.id.w_boost, th.ink);
                    String rl = roles == null ? "" : QiPathWidget.join(roles, 3).replace(", ", " · ");
                    v.setTextViewText(R.id.w_boost, "Your elements\n" + (names == null ? "" : QiPathWidget.join(names, 2).replace(", ", " · ")) + (rl.length() > 0 ? "\n" + rl : ""));
                    v.setTextColor(R.id.w_wear, th.ink2);
                    v.setTextViewText(R.id.w_wear, theme == null || theme.optString("wear").length() == 0 ? "" : "Wear " + theme.optString("wear"));
                    JSONArray animals = data.optJSONArray("animals");
                    for (int k = 0; k < 3; k++) {
                        int[] ids = QiPathWidget.ANIMAL_IDS[k];
                        if (animals != null && k < animals.length()) {
                            JSONObject an = animals.getJSONObject(k);
                            v.setViewVisibility(ids[0], android.view.View.VISIBLE);
                            // Pre-drawn medallions (res/drawable-nodpi/medal_*.png): a picture handed to a list row can be swapped
                            // for the widget's own background on some launchers, so the rows use resources instead.
                            int res = ctx.getResources().getIdentifier("medal_" + an.optString("key"), "drawable", ctx.getPackageName());
                            if (res != 0) v.setImageViewResource(ids[0], res);
                            v.setTextViewText(ids[1], an.optString("en") + " " + an.optString("cn"));
                            v.setTextColor(ids[1], th.ink);
                        } else {
                            v.setViewVisibility(ids[0], android.view.View.GONE);
                            v.setTextViewText(ids[1], "");
                        }
                    }
                    return v;
                }
                if ("struct".equals(r)) {
                    RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_struct);
                    v.setTextColor(R.id.w_struct, th.accent);
                    JSONObject best = d.optJSONObject("best");
                    if (best != null) {
                        v.setTextViewText(R.id.w_struct, "✦ Best structure " + best.optString("range") + " · back to " + best.optString("dir") + " · " + best.optString("form") + "  ›");
                        v.setOnClickFillInIntent(R.id.w_struct, fill("qipath://manifest?d=" + m.today + "&h=" + best.optInt("h") + "&p=" + best.optInt("num") + "&f=" + best.optString("fid")));
                    } else {
                        v.setTextViewText(R.id.w_struct, "No strong structure today  ›");
                        v.setOnClickFillInIntent(R.id.w_struct, fill("qipath://structures"));
                    }
                    return v;
                }
                if ("purpose".equals(r)) {
                    RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_purpose);
                    v.setTextViewText(R.id.w_purpose, purposeLabel);
                    v.setTextColor(R.id.w_purpose, th.ink);
                    v.setTextColor(R.id.w_prev, th.accent);
                    v.setTextColor(R.id.w_next, th.accent);
                    v.setInt(R.id.w_prev, "setBackgroundResource", btnBg);
                    v.setInt(R.id.w_next, "setBackgroundResource", btnBg);
                    v.setOnClickFillInIntent(R.id.w_prev, fill("qipath://widget/prev"));
                    v.setOnClickFillInIntent(R.id.w_next, fill("qipath://widget/next"));
                    return v;
                }
                if (r.startsWith("hour")) {
                    int k = Integer.parseInt(r.substring(4));
                    RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_hour);
                    v.setInt(R.id.w_seat, "setBackgroundResource", btnBg);
                    v.setInt(R.id.w_script, "setBackgroundResource", btnBg);
                    v.setTextColor(R.id.w_seat, th.accent);
                    v.setTextColor(R.id.w_script, th.accent);
                    if (k >= picks.size()) {
                        v.setTextViewText(R.id.w_h, "The best of today is behind you — rest well");
                        v.setTextColor(R.id.w_h, th.ink2);
                        v.setViewVisibility(R.id.w_seat, android.view.View.GONE);
                        v.setViewVisibility(R.id.w_script, android.view.View.GONE);
                        return v;
                    }
                    Object[] pk = picks.get(k);
                    JSONObject h = (JSONObject) pk[1], pp = (JSONObject) pk[2];
                    String when = pk[3] + " " + h.optString("branch") + " " + h.optString("range");
                    v.setOnClickFillInIntent(R.id.w_seat, fill("qipath://exec?d=" + pk[0] + "&h=" + h.optInt("h") + "&a=" + act));
                    if (pp == null) {
                        String w = h.optString("warn");
                        v.setTextViewText(R.id.w_h, when + "\nA pause hour — rest and prepare" + (w.length() > 0 ? " (" + w + ")" : ""));
                        v.setTextColor(R.id.w_h, th.ink2);
                        v.setViewVisibility(R.id.w_script, android.view.View.GONE);
                        return v;
                    }
                    v.setTextColor(R.id.w_h, th.ink);
                    v.setTextViewText(R.id.w_h, when + "\nBack to " + pp.optString("dir") + " · " + pp.optString("door") + (pp.optString("form").length() > 0 ? " · " + pp.optString("form") : ""));
                    v.setViewVisibility(R.id.w_script, android.view.View.VISIBLE);
                    v.setOnClickFillInIntent(R.id.w_script, fill("qipath://manifest?d=" + pk[0] + "&h=" + h.optInt("h") + "&p=" + pp.optInt("num") + "&f=" + pp.optString("fid")));
                    return v;
                }
                RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_foot);
                v.setTextColor(R.id.w_foot, th.ink2);
                v.setTextViewText(R.id.w_foot, data.optString("name") + " · updated " + data.optString("built") + " · open QiPath to refresh");
                v.setOnClickFillInIntent(R.id.w_foot, fill("qipath://structures"));
                return v;
            } catch (Exception e) {
                RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_sec_foot);
                v.setTextViewText(R.id.w_foot, "Open QiPath Pro to refresh.");
                return v;
            }
        }
    }
}
