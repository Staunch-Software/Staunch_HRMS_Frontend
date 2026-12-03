// App only: shows the user's new in-app notifications as phone notifications.
// No push service: it checks on start, when the app comes to the front and
// every 60 s while it is in the foreground. The last shown id is kept per
// login in Preferences so nothing is shown twice; tapping one opens its link.
import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { getAuthToken } from "./apiClient";
import { getStoredUser } from "./authService";
import { notificationApiService } from "./notificationApiService";
import { isNativeApp, storeGet, storeSet } from "./mobileAttendance/native";

const KEY_LAST_SHOWN = "phone_notifications_last_shown";
const POLL_MS = 60000;
const FIRST_RUN_MAX = 5;
const MAX_ANDROID_ID = 2147483647;

let started = false;
let timer = null;
let checking = false;
let permission = null;

const userKey = () => {
  const user = getStoredUser();
  return user ? String(user.id ?? user.username ?? "") : "";
};

const ensurePermission = async () => {
  if (permission) return permission;
  try {
    let status = await LocalNotifications.checkPermissions();
    if (status.display === "prompt" || status.display === "prompt-with-rationale") {
      status = await LocalNotifications.requestPermissions();
    }
    permission = status.display;
  } catch (e) {
    permission = "denied";
  }
  return permission;
};

const openLink = (link) => {
  if (!link || !link.startsWith("/")) return;
  if (window.location.pathname === link) return;
  window.history.pushState({}, "", link);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

export const checkNotifications = async () => {
  if (checking || !getAuthToken()) return;
  const user = userKey();
  if (!user) return;
  checking = true;
  try {
    if ((await ensurePermission()) !== "granted") return;
    const seen = (await storeGet(KEY_LAST_SHOWN, {})) || {};
    const lastId = seen[user];
    const { items = [] } = await notificationApiService.list({ unreadOnly: true, limit: 20 });
    let fresh = items.filter((n) => lastId === undefined || n.id > lastId);
    if (lastId === undefined) fresh = fresh.slice(0, FIRST_RUN_MAX);
    const newest = items.reduce((max, n) => Math.max(max, n.id), lastId ?? 0);
    if (fresh.length) {
      await LocalNotifications.schedule({
        notifications: fresh.reverse().map((n) => ({
          id: n.id % MAX_ANDROID_ID,
          title: n.title,
          body: n.message || "",
          largeBody: n.message || undefined,
          extra: { link: n.link || null, notificationId: n.id },
        })),
      });
    }
    if (newest !== lastId) await storeSet(KEY_LAST_SHOWN, { ...seen, [user]: newest });
  } catch (e) {
    // Offline or signed out: try again on the next check.
  } finally {
    checking = false;
  }
};

const startTimer = () => {
  if (!timer) timer = setInterval(checkNotifications, POLL_MS);
};

const stopTimer = () => {
  if (timer) clearInterval(timer);
  timer = null;
};

export const startPhoneNotifications = () => {
  if (started || !isNativeApp()) return;
  started = true;
  LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
    const { link, notificationId } = notification?.extra || {};
    if (notificationId) notificationApiService.markRead(notificationId).catch(() => {});
    openLink(link);
  });
  App.addListener("appStateChange", ({ isActive }) => {
    if (isActive) {
      checkNotifications();
      startTimer();
    } else {
      stopTimer();
    }
  });
  checkNotifications();
  startTimer();
};
