// src/services/wfhApiService.js
// Work-from-home requests: HR administration (wfhApiService.hr) and employee
// self-service / department-manager approvals (wfhApiService.me).
import { apiGet, apiPostJson } from "./apiClient";
import { formatDate } from "./leaveApiService";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const withComment = (comment) => ({ comment: comment || null });

export const wfhApiService = {
  hr: {
    list: (filters) => apiGet(`/wfh-requests${query(filters)}`),
    preview: (params) => apiGet(`/wfh-requests/preview${query(params)}`),
    record: (data) => apiPostJson("/wfh-requests", data),
    approve: (id, comment) => apiPostJson(`/wfh-requests/${id}/approve`, withComment(comment)),
    reject: (id, comment) => apiPostJson(`/wfh-requests/${id}/reject`, withComment(comment)),
    cancel: (id, comment) => apiPostJson(`/wfh-requests/${id}/cancel`, withComment(comment)),
  },

  me: {
    rules: () => apiGet("/me/wfh-rules"),
    preview: ({ from, to, half }) => apiGet(`/me/wfh-preview${query({ from, to, half })}`),
    list: () => apiGet("/me/wfh-requests"),
    apply: (data) => apiPostJson("/me/wfh-requests", data),
    cancel: (id) => apiPostJson(`/me/wfh-requests/${id}/cancel`, {}),
    decide: (id, approve, comment) =>
      apiPostJson(`/me/approvals/wfh/${id}/${approve ? "approve" : "reject"}`, withComment(comment)),
  },
};

const HALF_SHORT = { FIRST_HALF: "1st half", SECOND_HALF: "2nd half" };

export const describeWfhRange = (r) => {
  if (r.from_date === r.to_date) {
    const half = HALF_SHORT[r.half];
    return `${formatDate(r.from_date)}${half ? ` (${half})` : ""}`;
  }
  return `${formatDate(r.from_date)} - ${formatDate(r.to_date)}`;
};
