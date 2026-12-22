// src/services/bankChangeApiService.js
// Bank account change requests: employee self-service (me) and HR approvals (hr).
import { apiGet, apiGetBlob, apiPostForm, apiPostJson } from "./apiClient";

export const DOCUMENT_TYPES = [
  { value: "CANCELLED_CHEQUE", label: "Cancelled cheque" },
  { value: "BANK_PASSBOOK", label: "Bank passbook" },
  { value: "BANK_STATEMENT", label: "Bank statement" },
];

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

export const STATUS_META = {
  PENDING_HR: { label: "Pending HR", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
};
export const statusMeta = (status) => STATUS_META[status] || { label: status, tone: "neutral" };

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const bankChangeApiService = {
  me: {
    bankDetails: () => apiGet("/me/bank-details"),
    list: () => apiGet("/me/bank-change-requests"),
    get: (id) => apiGet(`/me/bank-change-requests/${id}`),
    // values: form fields; file: the supporting document (File)
    create: (values, file) => {
      const form = new FormData();
      Object.entries(values).forEach(([key, value]) => {
        if (value !== undefined && value !== null) form.append(key, value);
      });
      if (file) form.append("document", file);
      return apiPostForm("/me/bank-change-requests", form);
    },
    document: (id) => apiGetBlob(`/me/bank-change-requests/${id}/document`, "document"),
  },

  hr: {
    list: (status, search) => apiGet(`/hr/bank-change-requests${query({ status, search })}`),
    counts: () => apiGet("/hr/bank-change-requests/counts"),
    get: (id) => apiGet(`/hr/bank-change-requests/${id}`),
    document: (id) => apiGetBlob(`/hr/bank-change-requests/${id}/document`, "document"),
    approve: (id, remarks) => apiPostJson(`/hr/bank-change-requests/${id}/approve`, { remarks: remarks || null }),
    reject: (id, remarks) => apiPostJson(`/hr/bank-change-requests/${id}/reject`, { remarks }),
  },
};
