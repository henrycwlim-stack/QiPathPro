package com.qipath.pro;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.Surface;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * QPCompass: the magnetic heading from Android's rotation-vector sensor (gyroscope, accelerometer and
 * magnetometer fused by the system), the same source native compass apps use. Emits "heading" events with
 * the heading in degrees (0 = magnetic north), the magnetometer's accuracy (0 unreliable – 3 high) and
 * the field strength in microtesla, which is far from the Earth's 25–65 µT near magnets and steel.
 * Tilt-compensated: the top edge of the screen when the phone is nearer flat, the back camera's direction when upright.
 */
@CapacitorPlugin(name = "QPCompass")
public class CompassPlugin extends Plugin implements SensorEventListener {
    private SensorManager sm;
    private Sensor rot, mag;
    private boolean running = false;
    private int accuracy = -1;
    private float field = 0f;
    private long lastEmit = 0;
    private final float[] R = new float[9];

    @Override
    public void load() {
        sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sm != null) {
            rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
            if (rot == null) rot = sm.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
            mag = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        JSObject r = new JSObject();
        if (sm == null || rot == null) { r.put("available", false); call.resolve(r); return; }
        if (!running) {
            sm.registerListener(this, rot, SensorManager.SENSOR_DELAY_GAME);
            if (mag != null) sm.registerListener(this, mag, SensorManager.SENSOR_DELAY_UI);
            running = true;
        }
        r.put("available", true);
        call.resolve(r);
    }

    /** Magnetic declination in degrees (east positive) at a place, from the World Magnetic Model built into Android. */
    @PluginMethod
    public void declination(PluginCall call) {
        Double lat = call.getDouble("lat"), lon = call.getDouble("lon");
        if (lat == null || lon == null) { call.reject("lat and lon are needed"); return; }
        GeomagneticField g = new GeomagneticField(lat.floatValue(), lon.floatValue(), 0f, System.currentTimeMillis());
        JSObject r = new JSObject();
        try { r.put("declination", (double) g.getDeclination()); r.put("field", (double) g.getFieldStrength() / 1000.0); } catch (Exception e) { }
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        halt();
        call.resolve();
    }

    private void halt() {
        if (sm != null && running) sm.unregisterListener(this);
        running = false;
    }

    @Override
    protected void handleOnPause() { if (running) { sm.unregisterListener(this); } }

    @Override
    protected void handleOnResume() {
        if (running && sm != null) {
            sm.registerListener(this, rot, SensorManager.SENSOR_DELAY_GAME);
            if (mag != null) sm.registerListener(this, mag, SensorManager.SENSOR_DELAY_UI);
        }
    }

    @Override
    protected void handleOnDestroy() { halt(); }

    private int screenRotation() {
        try {
            WindowManager wm = (WindowManager) getContext().getSystemService(Context.WINDOW_SERVICE);
            return wm.getDefaultDisplay().getRotation();
        } catch (Exception e) { return Surface.ROTATION_0; }
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        int type = e.sensor.getType();
        if (type == Sensor.TYPE_MAGNETIC_FIELD) {
            float x = e.values[0], y = e.values[1], z = e.values[2];
            field = (float) Math.sqrt(x * x + y * y + z * z);
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastEmit < 40) return;
        lastEmit = now;
        SensorManager.getRotationMatrixFromVector(R, e.values);
        // R maps device axes to world axes (x east, y north, z up). Screen-up as a device axis:
        float ux, uy;
        switch (screenRotation()) {
            case Surface.ROTATION_90: ux = 1; uy = 0; break;
            case Surface.ROTATION_180: ux = 0; uy = -1; break;
            case Surface.ROTATION_270: ux = -1; uy = 0; break;
            default: ux = 0; uy = 1;
        }
        double east = R[0] * ux + R[1] * uy, north = R[3] * ux + R[4] * uy;
        double tilt = Math.sqrt(east * east + north * north);
        if (tilt < 0.45) { east = -R[2]; north = -R[5]; }   // held upright: where the back camera looks
        double h = Math.toDegrees(Math.atan2(east, north));
        if (h < 0) h += 360;
        try {
            JSObject d = new JSObject();
            d.put("heading", h);
            d.put("accuracy", accuracy);
            d.put("field", (double) field);
            d.put("upright", tilt < 0.45);
            // Level: the tilt of the top edge (pitch) and right edge (roll) above the horizon; camera elevation of the back axis.
            d.put("pitch", Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, R[7])))));
            d.put("roll", Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, R[6])))));
            d.put("elev", Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, -R[8])))));
            notifyListeners("heading", d);
        } catch (Exception ex) { /* a dropped sample is harmless */ }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int acc) {
        if (sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) accuracy = acc;
    }
}
