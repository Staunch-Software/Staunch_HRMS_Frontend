// src/services/notificationApiService.js
// The signed-in user's own notifications (HR and employee logins).

import { apiGet, apiPostJson } from "./apiClient";

export const notificationApiService = {
  list: ({ unreadOnly = false, limit = 20, beforeId } = {}) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (unreadOnly) params.set("unread_only", "true");
    if (beforeId) params.set("before_id", String(beforeId));
    return apiGet(`/notifications?${params.toString()}`);
  },
  unreadCount: async () => (await apiGet("/notifications/unread-count")).unread_count,
  markRead: (id) => apiPostJson(`/notifications/${id}/read`, {}),
  markAllRead: () => apiPostJson("/notifications/read-all", {}),
};

// "just now", "5 min ago", "3 h ago", "2 d ago", then the date.
export const relativeTime = (value, now = new Date()) => {
  if (!value) return "";
  const then = new Date(value);
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return then.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
};
