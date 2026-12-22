package com.qipath.pro;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;

/**
 * An invisible hop for taps inside the widget's scrolling list. A list can carry only one kind of tap, so every row sends
 * its qipath:// link here: the purpose arrows (qipath://widget/prev and /next) change the purpose and redraw the widget
 * without opening the app; every other link is passed on to the app.
 */
public class WidgetActionActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Uri u = getIntent() == null ? null : getIntent().getData();
        if (u != null && "widget".equals(u.getHost())) {
            SharedPreferences p = getSharedPreferences(QiPathWidget.PREFS, Context.MODE_PRIVATE);
            int n = QiPathWidget.purposeCount(p);
            int i = p.getInt("purpose", 0) + ("/next".equals(u.getPath()) ? 1 : -1);
            p.edit().putInt("purpose", ((i % n) + n) % n).apply();
            QiPathWidget.refreshAll(this);
        } else if (u != null) {
            Intent open = new Intent(Intent.ACTION_VIEW, u, this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(open);
        }
        finish();
        overridePendingTransition(0, 0);
    }
}
