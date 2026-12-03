// Full and final settlements and their settings.
import { apiDelete, apiGet, apiGetBlob, apiPostJson, apiPutJson, triggerBlobDownload } from "./apiClient";

const download = async (path, fallback) => {
  const { blob, filename } = await apiGetBlob(path, fallback);
  triggerBlobDownload(blob, filename);
};

export const finalSettlementApiService = {
  getSettings: () => apiGet("/final-settlement-settings"),
  updateSettings: (body) => apiPutJson("/final-settlement-settings", body),

  list: (status) => apiGet(`/final-settlements${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  employeeDefaults: (employeeId) => apiGet(`/final-settlements/employee-defaults/${employeeId}`),
  preview: (body) => apiPostJson("/final-settlements/preview", body),
  create: (body) => apiPostJson("/final-settlements", body),
  get: (id) => apiGet(`/final-settlements/${id}`),
  update: (id, body) => apiPutJson(`/final-settlements/${id}`, body),
  recalculate: (id) => apiPostJson(`/final-settlements/${id}/recalculate`, {}),
  addManualLine: (id, body) => apiPostJson(`/final-settlements/${id}/manual-lines`, body),
  removeManualLine: (id, lineId) => apiDelete(`/final-settlements/${id}/manual-lines/${lineId}`),
  submit: (id) => apiPostJson(`/final-settlements/${id}/submit`, {}),
  approve: (id) => apiPostJson(`/final-settlements/${id}/approve`, {}),
  markPaid: (id, body) => apiPostJson(`/final-settlements/${id}/mark-paid`, body),
  cancel: (id, reason) => apiPostJson(`/final-settlements/${id}/cancel`, { reason: reason || null }),

  downloadPdf: (id, code) => download(`/final-settlements/${id}/statement.pdf`, `Final_Settlement_${code || id}.pdf`),
  downloadExcel: (id, code) => download(`/final-settlements/${id}/statement.xlsx`, `Final_Settlement_${code || id}.xlsx`),
};
