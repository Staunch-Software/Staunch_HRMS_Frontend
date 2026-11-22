// Capacitor bridge for app attendance. In a browser every call falls back to
// web APIs (no mock detection, no Wi-Fi, no monotonic clock across reloads).
import { Capacitor, registerPlugin } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { Preferences } from "@capacitor/preferences";

export const HrmsAttendance = registerPlugin("HrmsAttendance");

export const isNativeApp = () => Capacitor.isNativePlatform();

export const storeGet = async (key, fallback = null) => {
  try {
    const { value } = await Preferences.get({ key });
    return value ? JSON.parse(value) : fallback;
  } catch (e) {
    return fallback;
  }
};

export const storeSet = async (key, value) => {
  try {
    if (value === null || value === undefined) await Preferences.remove({ key });
    else await Preferences.set({ key, value: JSON.stringify(value) });
  } catch (e) {
    // Storage unavailable: the value just will not persist.
  }
};

export const newUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
};

export const readClock = async () => {
  if (isNativeApp()) {
    try {
      return await HrmsAttendance.getClock();
    } catch (e) {
      // Fall through to the web clock.
    }
  }
  return { elapsedRealtime: performance.now(), wallTime: Date.now(), bootCount: -2, web: true };
};

export const ensureLocationPermission = async () => {
  if (!isNativeApp()) return "granted";
  let status = await Geolocation.checkPermissions();
  if (status.location !== "granted") status = await Geolocation.requestPermissions({ permissions: ["location"] });
  return status.location;
};

const webPosition = (timeout) =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser cannot share its location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          isMock: false,
          time: pos.timestamp,
        }),
      (err) => reject(new Error(err.message || "Location is unavailable.")),
      { enableHighAccuracy: true, timeout, maximumAge: 0 }
    );
  });

// One fresh fix: { latitude, longitude, accuracy, isMock, time }.
export const getLocation = async (timeout = 20000) => {
  if (!isNativeApp()) return webPosition(timeout);
  const permission = await ensureLocationPermission();
  if (permission !== "granted") throw new Error("Allow location access for Staunch HRMS to mark attendance.");
  return HrmsAttendance.getLocation({ timeout });
};

export const watchLocation = async (onPosition) => {
  if (!isNativeApp()) {
    if (!navigator.geolocation) return () => {};
    const id = navigator.geolocation.watchPosition(
      (pos) => onPosition({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }
  const permission = await ensureLocationPermission();
  if (permission !== "granted") return () => {};
  const id = await Geolocation.watchPosition({ enableHighAccuracy: true, maximumAge: 10000 }, (pos) => {
    if (pos) onPosition({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy });
  });
  return () => Geolocation.clearWatch({ id });
};

// { bssid, ssid, wifiEnabled }; bssid is null in a browser or when not connected.
export const getWifi = async () => {
  if (!isNativeApp()) return { bssid: null, ssid: null, wifiEnabled: false };
  try {
    return await HrmsAttendance.getWifi();
  } catch (e) {
    return { bssid: null, ssid: null, wifiEnabled: false };
  }
};

export const getDeviceModel = async () => {
  if (!isNativeApp()) return navigator.userAgent.slice(0, 150);
  try {
    const info = await HrmsAttendance.getDeviceInfo();
    return `${info.manufacturer || ""} ${info.model || ""}`.trim();
  } catch (e) {
    return "Android";
  }
};

export const haversineM = (lat1, lng1, lat2, lng2) => {
  const r = 6371008.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lng2 - lng1);
  const a = Math.sin(dp / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)));
};

export const normalizeBssid = (value) => {
  const raw = String(value || "").replace(/[\s\-.:]/g, "").toLowerCase();
  if (!/^[0-9a-f]{12}$/.test(raw)) return null;
  const bssid = raw.match(/.{2}/g).join(":");
  return bssid === "02:00:00:00:00:00" || bssid === "00:00:00:00:00:00" ? null : bssid;
};
