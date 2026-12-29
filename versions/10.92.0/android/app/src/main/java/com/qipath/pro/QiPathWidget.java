package com.qipath.pro;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Bundle;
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
    static final int[] DAY_IDS = {R.id.w_d1, R.id.w_d2, R.id.w_d3, R.id.w_d4};
    static final int[][] ANIMAL_IDS = {{R.id.w_a1, R.id.w_a1t}, {R.id.w_a2, R.id.w_a2t}, {R.id.w_a3, R.id.w_a3t}};

    /* Element palettes, index 0 Wood 1 Fire 2 Earth 3 Metal 4 Water: { deep, deep2, glow, accent, soft text }.
       Quiet, low-saturation tones: jade, rose-coral, ochre, champagne silver and moonlit blue. */
    private static final int[][] PAL = {
        {0xFF101C16, 0xFF1C3226, 0xFF4F8A64, 0xFFA9D3B0, 0xFFDCEBDD},
        {0xFF1E1216, 0xFF3A1F26, 0xFF9A4B4B, 0xFFEDB29C, 0xFFF4E1D9},
        {0xFF1D170F, 0xFF372B1A, 0xFF8C6E39, 0xFFE2C487, 0xFFF1E6CF},
        {0xFF16181D, 0xFF2B2E36, 0xFF8A8576, 0xFFE8E0CC, 0xFFF3EFE6},
        {0xFF0C1520, 0xFF16293D, 0xFF3D6E9C, 0xFFA9C9E6, 0xFFDDE9F4}};
    private static final String[] ELEM_CN = {"木", "火", "土", "金", "水"};

    private static int withAlpha(int c, int a) { return (c & 0x00FFFFFF) | (a << 24); }

    /** The colour roles the app works out from the favourable elements (QPWidgetData.colourTheme). */
    static class Theme {
        boolean light; int bg1, bg2, glow, rim1, rim2, ink, ink2, accent, good, bad;
    }
    private static int col(JSONObject o, String k, int dflt) {
        try { String h = o == null ? null : o.optString(k, null); return h == null || h.length() < 7 ? dflt : Color.parseColor(h); } catch (Exception e) { return dflt; }
    }
    static Theme theme(JSONObject c, int e1, int e2) {
        Theme t = new Theme();
        t.light = c != null && c.optBoolean("light", false);
        t.bg1 = col(c, "bg1", PAL[e1][0]); t.bg2 = col(c, "bg2", PAL[e1][1]);
        t.glow = col(c, "glow", PAL[e1][2]); t.rim1 = col(c, "rim1", PAL[e2][3]); t.rim2 = col(c, "rim2", PAL[e2][4]);
        t.ink = col(c, "ink", 0xFFF6F1E7); t.ink2 = col(c, "ink2", PAL[e1][4]); t.accent = col(c, "accent", PAL[e1][3]);
        t.good = col(c, "good", 0xFFB9D8BE); t.bad = col(c, "bad", 0xFFE2B9B0);
        return t;
    }

    private static int animalRes(Context ctx, String key) {
        return ctx.getResources().getIdentifier("zodiac_" + key, "drawable", ctx.getPackageName());
    }

    private static Bitmap loadAnimal(Context ctx, String key) {
        int res = animalRes(ctx, key);
        if (res == 0) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        return BitmapFactory.decodeResource(ctx.getResources(), res, o);
    }

    /** A paint that turns the grey animal artwork into tones of one colour, keeping its shading. */
    private static Paint tint(int color, int alpha) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        float r = Color.red(color) / 255f, g = Color.green(color) / 255f, b = Color.blue(color) / 255f;
        p.setColorFilter(new ColorMatrixColorFilter(new ColorMatrix(new float[]{
            r, 0, 0, 0, 0,  0, g, 0, 0, 0,  0, 0, b, 0, 0,  0, 0, 0, alpha / 255f, 0})));
        return p;
    }

    /** The widget's background in the theme: the background element's two tones, a soft glow and ripple rings in the rim
        element's colour, a calm wave, the first boosting animal as a faint guardian, and the rim — a gradient band in the
        rim element's colours with a fine inner line in the text colour. */
    static Bitmap background(Context ctx, int w, int h, Theme t, String guardian) {
        float dp = ctx.getResources().getDisplayMetrics().density;
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        float rad = Math.min(22 * dp, w / 10f), rimW = 3.2f * dp;
        RectF box = new RectF(0, 0, w, h);
        Path clip = new Path();
        clip.addRoundRect(box, rad, rad, Path.Direction.CW);
        c.save();
        c.clipPath(clip);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new LinearGradient(0, 0, w, h, new int[]{t.bg1, t.bg2, t.bg1}, new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
        c.drawRect(box, p);
        p.setShader(new RadialGradient(w * 0.88f, h * 0.06f, w * 0.75f, withAlpha(t.glow, t.light ? 0x38 : 0x55), withAlpha(t.glow, 0), Shader.TileMode.CLAMP));
        c.drawRect(box, p);
        p.setShader(new RadialGradient(w * 0.05f, h * 0.95f, w * 0.7f, withAlpha(t.rim2, t.light ? 0x26 : 0x30), withAlpha(t.rim2, 0), Shader.TileMode.CLAMP));
        c.drawRect(box, p);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1f, dp * 0.8f));
        for (int i = 1; i <= 6; i++) {
            p.setColor(withAlpha(t.rim1, Math.max(10, (t.light ? 70 : 52) - i * 8)));
            c.drawCircle(w * 0.9f, h * 0.05f, i * 26 * dp, p);
        }
        for (int k = 0; k < 3; k++) {
            Path wave = new Path();
            float y0 = h * (0.62f + k * 0.035f);
            wave.moveTo(-10, y0);
            for (int x = 0; x <= 4; x++) {
                float x1 = w * (x / 4f), xm = x1 - w / 8f;
                wave.quadTo(xm, y0 + ((x % 2 == 0) ? -1 : 1) * 10 * dp, x1, y0);
            }
            p.setColor(withAlpha(k == 1 ? t.rim2 : t.rim1, (t.light ? 40 : 26) - k * 6));
            c.drawPath(wave, p);
        }
        Bitmap an = guardian == null ? null : loadAnimal(ctx, guardian);
        if (an != null) {
            float s = w * 0.52f;
            c.drawBitmap(an, null, new RectF(w - s * 0.95f, h - s * 0.98f, w + s * 0.05f, h + s * 0.02f), tint(t.light ? t.rim1 : t.ink, t.light ? 40 : 30));
        }
        c.restore();
        // The rim: a gradient band in the rim element's two tones, then a fine inner line in the text colour.
        Paint r = new Paint(Paint.ANTI_ALIAS_FLAG);
        r.setStyle(Paint.Style.STROKE);
        r.setStrokeWidth(rimW);
        r.setShader(new LinearGradient(0, 0, w, h, new int[]{t.rim1, t.rim2, t.rim1, t.rim2}, new float[]{0f, 0.35f, 0.7f, 1f}, Shader.TileMode.CLAMP));
        c.drawRoundRect(new RectF(rimW / 2, rimW / 2, w - rimW / 2, h - rimW / 2), rad - rimW / 2, rad - rimW / 2, r);
        r.setShader(null);
        r.setStrokeWidth(Math.max(1f, dp * 0.7f));
        r.setColor(withAlpha(t.ink, 0x38));
        float in = rimW + 3 * dp;
        c.drawRoundRect(new RectF(in, in, w - in, h - in), Math.max(2, rad - in), Math.max(2, rad - in), r);
        return bm;
    }

    /** A medallion: the animal in its own element's colour inside a fine double ring. */
    static Bitmap medallion(Context ctx, String key, int elem) {
        int n = 132;
        Bitmap bm = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        int[] pal = PAL[Math.max(0, Math.min(4, elem))];
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new RadialGradient(n / 2f, n / 2f, n / 2f, withAlpha(pal[2], 0x70), withAlpha(pal[0], 0xB0), Shader.TileMode.CLAMP));
        c.drawCircle(n / 2f, n / 2f, n / 2f - 3, p);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(2.5f);
        p.setColor(withAlpha(pal[3], 0xCC));
        c.drawCircle(n / 2f, n / 2f, n / 2f - 3, p);
        p.setStrokeWidth(1f);
        p.setColor(withAlpha(pal[3], 0x66));
        c.drawCircle(n / 2f, n / 2f, n / 2f - 9, p);
        Bitmap an = loadAnimal(ctx, key);
        if (an != null) c.drawBitmap(an, null, new RectF(n * 0.17f, n * 0.15f, n * 0.83f, n * 0.81f), tint(pal[3], 255));
        return bm;
    }

    static String gentle(String verdict) {
        if ("Best".equals(verdict)) return "Excellent";
        if ("Fair".equals(verdict)) return "Steady";
        if ("Quiet".equals(verdict)) return "Gentle";
        if ("Avoid".equals(verdict)) return "Rest day";
        return verdict;
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle opts) {
        render(ctx, mgr, id);
    }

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

    static int purposeCount(SharedPreferences p) {
        try { return Math.max(1, new JSONObject(p.getString("data", "{}")).getJSONArray("purposes").length()); }
        catch (Exception e) { return 1; }
    }

    static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    }

    private static PendingIntent broadcast(Context ctx, String action, int code) {
        Intent i = new Intent(ctx, QiPathWidget.class).setAction(action);
        return PendingIntent.getBroadcast(ctx, code, i, flags());
    }

    static PendingIntent link(Context ctx, String uri, int code) {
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

    static String iso(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static String stars(int n) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < 5; i++) b.append(i < n ? "★" : "☆");
        return b.toString();
    }

    static String join(JSONArray a, int max) {
        StringBuilder b = new StringBuilder();
        if (a == null) return "";
        for (int i = 0; i < a.length() && i < max; i++) { if (i > 0) b.append(", "); b.append(a.optString(i)); }
        return b.toString();
    }

    static String shichen(int h) {
        int b = ((h + 1) / 2) % 12;
        int s = (b * 2 + 23) % 24;
        return BRANCH[b] + "時 " + String.format(Locale.US, "%02d:00–%02d:59", s, (s + 1) % 24);
    }

    /** The two-hour slot index (0 = 01:00 丑 … 11 = 23:00 子) of an hour, and whether it belongs to the previous date (00:xx). */
    static int slotOf(int h) { return h == 0 ? 11 : ((h - 1) / 2) % 12; }

    /** The model both the header and the scrolling list draw from: today's entry, the theme and the chosen purpose. */
    static class Model {
        JSONObject data, d; JSONArray days; int ti = -1, hour, e1 = 2, e2 = 2; String today; Theme th; String msg;
    }
    static Model model(Context ctx) {
        Model m = new Model();
        Calendar now = Calendar.getInstance();
        m.hour = now.get(Calendar.HOUR_OF_DAY);
        m.today = iso(now);
        try {
            m.data = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", "{}"));
            m.days = m.data.optJSONArray("days");
            for (int i = 0; m.days != null && i < m.days.length(); i++) if (m.today.equals(m.days.getJSONObject(i).optString("date"))) { m.ti = i; break; }
            if (m.ti < 0) { m.msg = m.days == null ? "Open QiPath Pro once to load your days." : "Open QiPath Pro to refresh — the saved days have run out."; return m; }
            m.d = m.days.getJSONObject(m.ti);
            JSONObject theme = m.data.optJSONObject("theme");
            JSONArray els = theme == null ? null : theme.optJSONArray("elems");
            m.e1 = Math.max(0, Math.min(4, els != null && els.length() > 0 ? els.optInt(0, 2) : 2));
            m.e2 = Math.max(0, Math.min(4, els != null && els.length() > 1 ? els.optInt(1, m.e1) : m.e1));
            m.th = theme(m.data.optJSONObject("colours"), m.e1, m.e2);
        } catch (Exception e) { m.msg = "Open QiPath Pro to load your days."; m.ti = -1; }
        return m;
    }

    /** The fixed header (clock, date, 農曆, pillars), the painted background, and the scrolling list below. */
    static void render(Context ctx, AppWidgetManager mgr, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_qipath);
        Model m = model(ctx);
        v.setOnClickPendingIntent(R.id.w_time, link(ctx, "qipath://day", 10));
        v.setTextViewText(R.id.w_lunar, shichen(m.hour));
        // The list: its rows come from WidgetService; taps inside it go through WidgetActionActivity.
        Intent svc = new Intent(ctx, WidgetService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        svc.setData(Uri.parse(svc.toUri(Intent.URI_INTENT_SCHEME)));
        v.setRemoteAdapter(R.id.w_list, svc);
        v.setEmptyView(R.id.w_list, R.id.w_empty);
        int tf = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        v.setPendingIntentTemplate(R.id.w_list, PendingIntent.getActivity(ctx, 50, new Intent(ctx, WidgetActionActivity.class), tf));
        if (m.ti >= 0 && m.th != null) {
            Theme th = m.th;
            JSONObject d = m.d;
            v.setTextColor(R.id.w_time, th.ink);
            v.setTextColor(R.id.w_date, th.ink);
            v.setTextColor(R.id.w_lunar, th.accent);
            v.setTextColor(R.id.w_pillars, th.ink2);
            v.setTextColor(R.id.w_empty, th.ink);
            v.setTextViewText(R.id.w_lunar, d.optString("lunarYear") + " " + d.optString("lunar") + " · " + shichen(m.hour));
            v.setTextViewText(R.id.w_pillars, d.optString("yearPillar") + "年 " + d.optString("monthPillar") + "月 " + d.optString("pillar") + "日 · " + d.optString("mansion") + "宿");
            JSONArray animals = m.data.optJSONArray("animals");
            String guardian = null;
            try { guardian = animals != null && animals.length() > 0 ? animals.getJSONObject(0).optString("key") : null; } catch (Exception ignored) { }
            Bundle o = mgr.getAppWidgetOptions(id);
            float dens = ctx.getResources().getDisplayMetrics().density;
            int wdp = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), hdp = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
            if (wdp < 200) wdp = 320;
            if (hdp < 200) hdp = 470;
            float sc = Math.min(dens, 640f / wdp);
            v.setImageViewBitmap(R.id.w_bg, background(ctx, Math.round(wdp * sc), Math.round(hdp * sc), th, guardian));
        } else {
            v.setTextViewText(R.id.w_empty, m.msg == null ? "Open QiPath Pro to load your days." : m.msg);
            v.setOnClickPendingIntent(R.id.w_empty, link(ctx, "qipath://structures", 16));
        }
        mgr.updateAppWidget(id, v);
        mgr.notifyAppWidgetViewDataChanged(id, R.id.w_list);
    }
}
