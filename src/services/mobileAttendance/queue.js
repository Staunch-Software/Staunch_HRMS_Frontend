// Offline punch queue kept in Preferences. Every punch is queued first and
// uploaded right away when possible; queued punches upload again on
// reconnect, when the app comes back to the foreground and at start-up.
// The device token lets them upload after the session has expired.
import { Network } from "@capacitor/network";
import { authHeadersFor, clearRegistration, getRegistration, mobileFetch } from "./client";
import { isNativeApp, storeGet, storeSet } from "./native";

const KEY_QUEUE = "hrms_punch_queue";
const KEEP_DONE = 60;
const STATUS_BY_RESULT = { ACCEPTED: "accepted", FLAGGED: "flagged", REJECTED: "rejected" };

const listeners = new Set();
let flushing = null;

const notify = (items) => listeners.forEach((fn) => fn(items));

export const subscribeQueue = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const readQueue = () => storeGet(KEY_QUEUE, []);

const writeQueue = async (items) => {
  const pending = items.filter((i) => i.status === "queued");
  const done = items.filter((i) => i.status !== "queued").slice(-KEEP_DONE);
  const next = [...done, ...pending].sort((a, b) => a.created_at.localeCompare(b.created_at));
  await storeSet(KEY_QUEUE, next);
  notify(next);
  return next;
};

export const enqueuePunch = async (employeeId, payload) => {
  const items = await readQueue();
  const item = {
    client_uuid: payload.client_uuid,
    employee_id: employeeId,
    payload,
    status: "queued",
    created_at: new Date().toISOString(),
  };
  await writeQueue([...items, item]);
  return item;
};

const uploadFor = async (employeeId, items) => {
  const headers = await authHeadersFor(employeeId);
  if (!headers["X-Device-Token"] && !headers.Authorization) return { items, error: null };
  try {
    const results = await mobileFetch("/me/mobile-punches", {
      method: "POST",
      headers,
      body: { punches: items.map((i) => i.payload) },
      timeoutMs: 20000,
    });
    const byUuid = Object.fromEntries((results || []).map((r) => [r.client_uuid, r]));
    const syncedAt = new Date().toISOString();
    return {
      items: items.map((i) => {
        const r = byUuid[i.client_uuid];
        return r ? { ...i, status: STATUS_BY_RESULT[r.status] || "error", result: r, synced_at: syncedAt, error: null } : i;
      }),
      error: null,
    };
  } catch (err) {
    if (err.status === 401 && headers["X-Device-Token"]) {
      const registration = await getRegistration();
      if (registration?.employee_id === employeeId) await clearRegistration();
    }
    // Not uploaded now: the server must treat it as captured offline. A
    // refusal that retrying cannot fix (bad data, feature off) stops retries.
    const permanent = [400, 403, 409, 422].includes(err.status);
    return {
      items: items.map((i) => ({
        ...i,
        status: permanent ? "error" : i.status,
        payload: permanent ? i.payload : { ...i.payload, captured_offline: true },
        error: err.message,
      })),
      error: err,
    };
  }
};

// Uploads every queued punch. Returns the updated queue; never throws.
export const flushQueue = () => {
  if (flushing) return flushing;
  flushing = (async () => {
    try {
      const items = await readQueue();
      const queued = items.filter((i) => i.status === "queued");
      if (!queued.length) return items;
      const byEmployee = {};
      queued.forEach((i) => {
        (byEmployee[i.employee_id] = byEmployee[i.employee_id] || []).push(i);
      });
      const updated = {};
      for (const [employeeId, group] of Object.entries(byEmployee)) {
        const { items: out } = await uploadFor(Number(employeeId), group);
        out.forEach((i) => {
          updated[i.client_uuid] = i;
        });
      }
      return writeQueue(items.map((i) => updated[i.client_uuid] || i));
    } finally {
      flushing = null;
    }
  })();
  return flushing;
};

let started = false;

export const startPunchSync = () => {
  if (started || !isNativeApp()) return;
  started = true;
  flushQueue();
  Network.addListener("networkStatusChange", (status) => {
    if (status.connected) flushQueue();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") flushQueue();
  });
};

export const isOnline = async () => {
  try {
    const status = await Network.getStatus();
    return status.connected;
  } catch (e) {
    return navigator.onLine;
  }
};
