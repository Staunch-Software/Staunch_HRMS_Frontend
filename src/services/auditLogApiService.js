// src/services/auditLogApiService.js
// HR activity history (who did what, to which employee, when).

import { apiGet, apiGetBlob, triggerBlobDownload } from "./apiClient";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const auditLogApiService = {
  list: (params) => apiGet(`/audit-logs${query(params)}`),

  filters: () => apiGet("/audit-logs/filters"),

  exportExcel: async (params) => {
    const { blob, filename } = await apiGetBlob(`/audit-logs/export${query(params)}`, "activity_history.xlsx");
    triggerBlobDownload(blob, filename);
  },
};
