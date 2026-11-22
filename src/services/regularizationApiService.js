// src/services/regularizationApiService.js
// Missed-punch requests: HR administration (regularizationApiService.hr) and
// employee self-service / manager approvals (regularizationApiService.me).
import { apiGet, apiPostJson } from "./apiClient";
import { formatDate, formatTime } from "./leaveApiService";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const withComment = (comment) => ({ comment: comment || null });

export const regularizationApiService = {
  hr: {
    list: (filters) => apiGet(`/regularizations${query(filters)}`),
    approve: (id, comment) => apiPostJson(`/regularizations/${id}/approve`, withComment(comment)),
    reject: (id, comment) => apiPostJson(`/regularizations/${id}/reject`, withComment(comment)),
    cancel: (id, comment) => apiPostJson(`/regularizations/${id}/cancel`, withComment(comment)),
  },

  me: {
    rules: () => apiGet("/me/regularization-rules"),
    day: (date) => apiGet(`/me/regularization-day${query({ date })}`),
    list: () => apiGet("/me/regularizations"),
    apply: (data) => apiPostJson("/me/regularizations", data),
    cancel: (id) => apiPostJson(`/me/regularizations/${id}/cancel`, {}),
    decide: (id, approve, comment) =>
      apiPostJson(`/me/approvals/regularization/${id}/${approve ? "approve" : "reject"}`, withComment(comment)),
  },
};

// "IN 09:30, OUT 18:30"
export const describePunchTimes = (r) =>
  [r.punch_in && `IN ${formatTime(r.punch_in)}`, r.punch_out && `OUT ${formatTime(r.punch_out)}`]
    .filter(Boolean)
    .join(", ");

export const describeMissedPunch = (r) => `${formatDate(r.date)}: ${describePunchTimes(r)}`;

const SIDE_LABELS = { IN: "IN filled", OUT: "OUT filled", "IN,OUT": "IN and OUT filled", "": "Nothing to fill (device data arrived)" };

export const appliedLabel = (r) => (r.applied_sides === null || r.applied_sides === undefined ? null : SIDE_LABELS[r.applied_sides]);
