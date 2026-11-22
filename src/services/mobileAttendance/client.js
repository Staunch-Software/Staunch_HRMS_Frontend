// App attendance: device registration, cached config and trusted time.
//
// Trusted time: every successful config call stores the server time together
// with the phone's monotonic clock (elapsedRealtime) and boot count. Offline,
// trusted = server time + elapsed since then. A reboot since that call, or a
// phone clock further than the tolerance from trusted time, marks the punch
// clock_suspect (the server re-checks and flags it).
import { API_BASE_URL, getAuthToken } from "../apiClient";
import { getStoredUser } from "../authService";
import { getDeviceModel, isNativeApp, newUuid, readClock, storeGet, storeSet } from "./native";

const KEY_DEVICE = "hrms_mobile_device";
const KEY_DEVICE_UUID = "hrms_device_uuid";
const KEY_ANCHOR = "hrms_time_anchor";
const KEY_CONFIG = "hrms_mobile_config";

let webAnchor = null;

export class MobileApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const currentEmployeeId = () => getStoredUser()?.employee_id ?? null;

export const getRegistration = () => storeGet(KEY_DEVICE);

const deviceUuid = async () => {
  let id = await storeGet(KEY_DEVICE_UUID);
  if (!id) {
    id = newUuid();
    await storeSet(KEY_DEVICE_UUID, id);
  }
  return id;
};

// Headers for an employee: their device token (if this phone is registered
// to them) and the session token (if the signed-in user is them).
export const authHeadersFor = async (employeeId) => {
  const headers = {};
  const registration = await getRegistration();
  if (registration && registration.employee_id === employeeId) headers["X-Device-Token"] = registration.token;
  const token = getAuthToken();
  if (token && currentEmployeeId() === employeeId) headers.Authorization = `Bearer ${token}`;
  return headers;
};

export const mobileFetch = async (path, { method = "GET", body, headers = {}, timeoutMs = 15000 } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    throw new MobileApiError("No connection to the server.", 0);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail)) detail = data.detail.map((d) => d.msg).join("; ");
    } catch (e) {
      // Non-JSON error body.
    }
    throw new MobileApiError(detail, response.status);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

// Registers this phone for the signed-in employee (native app only). Returns
// the registration, or throws MobileApiError (409 = another phone / employee).
export const ensureRegistered = async () => {
  const employeeId = currentEmployeeId();
  if (!isNativeApp() || employeeId == null || !getAuthToken()) return null;
  const existing = await getRegistration();
  if (existing && existing.employee_id === employeeId) return existing;
  const body = { device_uuid: await deviceUuid(), model: await getDeviceModel(), platform: "android" };
  const data = await mobileFetch("/me/mobile-devices/register", {
    method: "POST",
    body,
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
  const registration = { employee_id: employeeId, device_id: data.device_id, token: data.device_token };
  await storeSet(KEY_DEVICE, registration);
  return registration;
};

export const clearRegistration = () => storeSet(KEY_DEVICE, null);

const saveAnchor = async (serverTime, before, after) => {
  const anchor = {
    serverMs: Date.parse(serverTime),
    elapsed: (before.elapsedRealtime + after.elapsedRealtime) / 2,
    bootCount: after.bootCount,
  };
  if (after.web) webAnchor = anchor;
  else await storeSet(KEY_ANCHOR, anchor);
};

// Fresh config from the server (and a new time anchor), else the cached one
// with offline: true. Throws only when there is neither.
export const loadConfig = async ({ timeoutMs = 8000 } = {}) => {
  const employeeId = currentEmployeeId();
  const cached = await storeGet(KEY_CONFIG);
  try {
    const before = await readClock();
    const config = await mobileFetch("/me/mobile-config", { headers: await authHeadersFor(employeeId), timeoutMs });
    const after = await readClock();
    await saveAnchor(config.server_time, before, after);
    await storeSet(KEY_CONFIG, config);
    return { ...config, offline: false };
  } catch (err) {
    if (err.status === 401 && (await getRegistration())?.employee_id === employeeId) await clearRegistration();
    if (cached && cached.employee_id === employeeId) return { ...cached, offline: err.status === 0, error: err };
    throw err;
  }
};

export const trustedNow = async (toleranceMinutes = 5) => {
  const clock = await readClock();
  const anchor = clock.web ? webAnchor : await storeGet(KEY_ANCHOR);
  const deviceMs = clock.wallTime;
  if (!anchor) return { deviceMs, trustedMs: null, suspect: true, reason: "The app has not reached the server yet" };
  const rebooted = anchor.bootCount !== clock.bootCount || clock.elapsedRealtime < anchor.elapsed;
  if (rebooted) {
    return { deviceMs, trustedMs: null, suspect: true, reason: "The phone restarted since the last online check" };
  }
  const trustedMs = Math.round(anchor.serverMs + (clock.elapsedRealtime - anchor.elapsed));
  const suspect = Math.abs(trustedMs - deviceMs) > toleranceMinutes * 60000;
  return { deviceMs, trustedMs, suspect, reason: suspect ? "The phone clock is not set correctly" : null };
};
