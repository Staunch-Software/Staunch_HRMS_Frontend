package com.staunch.hrms;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import com.google.android.gms.tasks.CancellationTokenSource;

/**
 * Device facts the attendance page needs that the stock plugins do not give:
 * a monotonic clock for trusted time, a location fix with its mock flag, and
 * the connected Wi-Fi BSSID. Location permission is requested from JS through
 * the Geolocation plugin.
 */
@CapacitorPlugin(name = "HrmsAttendance")
public class HrmsAttendancePlugin extends Plugin {

    private static final String HIDDEN_BSSID = "02:00:00:00:00:00";

    private boolean hasLocationPermission() {
        Context context = getContext();
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @PluginMethod
    public void getClock(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("elapsedRealtime", SystemClock.elapsedRealtime());
        ret.put("wallTime", System.currentTimeMillis());
        int bootCount = -1;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            try {
                bootCount = Settings.Global.getInt(getContext().getContentResolver(), Settings.Global.BOOT_COUNT);
            } catch (Settings.SettingNotFoundException ignored) {
                bootCount = -1;
            }
        }
        ret.put("bootCount", bootCount);
        call.resolve(ret);
    }

    @PluginMethod
    public void getDeviceInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("manufacturer", Build.MANUFACTURER);
        ret.put("model", Build.MODEL);
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void getWifi(PluginCall call) {
        JSObject ret = new JSObject();
        WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        String bssid = null;
        String ssid = null;
        boolean enabled = wifi != null && wifi.isWifiEnabled();
        if (wifi != null && enabled && hasLocationPermission()) {
            WifiInfo info = wifi.getConnectionInfo();
            if (info != null) {
                bssid = info.getBSSID();
                ssid = info.getSSID();
            }
        }
        if (bssid != null && (bssid.equalsIgnoreCase(HIDDEN_BSSID) || bssid.startsWith("00:00:00"))) {
            bssid = null;
        }
        if (ssid != null) {
            ssid = ssid.replace("\"", "");
            if (ssid.equals("<unknown ssid>")) ssid = null;
        }
        ret.put("wifiEnabled", enabled);
        ret.put("bssid", bssid);
        ret.put("ssid", ssid);
        call.resolve(ret);
    }

    @PluginMethod
    public void getLocation(PluginCall call) {
        if (!hasLocationPermission()) {
            call.reject("Location permission is not granted", "PERMISSION_DENIED");
            return;
        }
        int timeout = call.getInt("timeout", 20000);
        FusedLocationProviderClient client = LocationServices.getFusedLocationProviderClient(getContext());
        CurrentLocationRequest request = new CurrentLocationRequest.Builder()
            .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
            .setDurationMillis(timeout)
            .setMaxUpdateAgeMillis(5000)
            .build();
        CancellationTokenSource cancel = new CancellationTokenSource();
        try {
            client.getCurrentLocation(request, cancel.getToken())
                .addOnSuccessListener(location -> {
                    if (location == null) {
                        call.reject("No location fix. Turn on location and try again.", "UNAVAILABLE");
                        return;
                    }
                    call.resolve(toJs(location));
                })
                .addOnFailureListener(e -> call.reject(e.getMessage(), "UNAVAILABLE"));
        } catch (SecurityException e) {
            call.reject("Location permission is not granted", "PERMISSION_DENIED");
        }
    }

    private JSObject toJs(Location location) {
        JSObject ret = new JSObject();
        ret.put("latitude", location.getLatitude());
        ret.put("longitude", location.getLongitude());
        ret.put("accuracy", location.hasAccuracy() ? location.getAccuracy() : null);
        ret.put("time", location.getTime());
        ret.put("ageMs", (SystemClock.elapsedRealtimeNanos() - location.getElapsedRealtimeNanos()) / 1000000L);
        boolean mock;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            mock = location.isMock();
        } else {
            mock = location.isFromMockProvider();
        }
        ret.put("isMock", mock);
        return ret;
    }
}
