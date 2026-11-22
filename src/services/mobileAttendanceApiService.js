// HR side of app attendance: office geofences, rules, punch review, phones.
import { apiDelete, apiGet, apiPostJson, apiPutJson } from "./apiClient";

const query = (params) => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return parts.length ? `?${parts.join("&")}` : "";
};

export const mobileAttendanceApiService = {
  listOffices: () => apiGet("/office-locations"),
  createOffice: (payload) => apiPostJson("/office-locations", payload),
  updateOffice: (id, payload) => apiPutJson(`/office-locations/${id}`, payload),
  deleteOffice: (id) => apiDelete(`/office-locations/${id}`),
  testLocation: (payload) => apiPostJson("/office-locations/test", payload),

  getSettings: () => apiGet("/mobile-attendance/settings"),
  updateSettings: (payload) => apiPutJson("/mobile-attendance/settings", payload),

  listPunches: (params = {}) => apiGet(`/mobile-punches${query(params)}`),
  counts: () => apiGet("/mobile-punches/counts"),
  approve: (id, note) => apiPostJson(`/mobile-punches/${id}/approve`, { note: note || null }),
  reject: (id, note) => apiPostJson(`/mobile-punches/${id}/reject`, { note: note || null }),

  listDevices: (params = {}) => apiGet(`/mobile-devices${query(params)}`),
  resetDevice: (employeeId) => apiPostJson(`/mobile-devices/${employeeId}/reset`, {}),
};
