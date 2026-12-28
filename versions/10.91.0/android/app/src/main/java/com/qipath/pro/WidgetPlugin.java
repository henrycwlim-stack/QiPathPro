package com.qipath.pro;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * QPWidget: the app hands the home-screen widget its next seven days (JSON from QPWidgetData.build) and can ask the
 * launcher to pin the widget. The data stays on this device, in the app's own preferences.
 */
@CapacitorPlugin(name = "QPWidget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data");
        if (data == null) { call.reject("No data"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(QiPathWidget.PREFS, Context.MODE_PRIVATE).edit().putString("data", data).apply();
        QiPathWidget.refreshAll(ctx);
        JSObject r = new JSObject();
        r.put("widgets", QiPathWidget.count(ctx));
        call.resolve(r);
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        r.put("widgets", QiPathWidget.count(ctx));
        r.put("canPin", Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(ctx).isRequestPinAppWidgetSupported());
        call.resolve(r);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        if (Build.VERSION.SDK_INT >= 26) {
            AppWidgetManager m = AppWidgetManager.getInstance(ctx);
            boolean ok = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(ctx, QiPathWidget.class), null, null);
            r.put("requested", ok);
        } else r.put("requested", false);
        call.resolve(r);
    }
}
