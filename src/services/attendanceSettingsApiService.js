// src/services/attendanceSettingsApiService.js
// HR attendance policy (default + location overrides), holidays, Saturday off and devices.
import { apiDelete, apiGet, apiGetBlob, apiPostForm, apiPostJson, apiPutJson, triggerBlobDownload } from "./apiClient";

export const attendanceSettingsApiService = {
  getPolicy: () => apiGet("/attendance-settings/policy"),
  updateDefaultPolicy: (policy) => apiPutJson("/attendance-settings/policy", policy),
  createOverride: (policy) => apiPostJson("/attendance-settings/policy/overrides", policy),
  updateOverride: (id, policy) => apiPutJson(`/attendance-settings/policy/overrides/${id}`, policy),
  deleteOverride: (id) => apiDelete(`/attendance-settings/policy/overrides/${id}`),

  listHolidays: (year) => apiGet(`/attendance-settings/holidays${year ? `?year=${year}` : ""}`),
  createHoliday: (holiday) => apiPostJson("/attendance-settings/holidays", holiday),
  updateHoliday: (id, holiday) => apiPutJson(`/attendance-settings/holidays/${id}`, holiday),
  deleteHoliday: (id) => apiDelete(`/attendance-settings/holidays/${id}`),
  downloadHolidayTemplate: async (year) => {
    const { blob, filename } = await apiGetBlob(`/attendance-settings/holidays/template?year=${year}`, `holidays_${year}_template.xlsx`);
    triggerBlobDownload(blob, filename);
  },
  importHolidays: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiPostForm("/attendance-settings/holidays/import", formData);
  },

  listWorkLocations: () => apiGet("/work-locations"),

  // HR-chosen Saturday off per month (HR_MONTHLY policies).
  getSaturdayOffs: (year, workLocationId) =>
    apiGet(`/attendance-settings/saturday-off?year=${year}${workLocationId ? `&work_location_id=${workLocationId}` : ""}`),
  setSaturdayOff: (month, offDate, workLocationId) =>
    apiPutJson(`/attendance-settings/saturday-off/${month}`, {
      off_date: offDate,
      work_location_id: workLocationId ? Number(workLocationId) : null,
    }),
  deleteSaturdayOff: (month, workLocationId) =>
    apiDelete(`/attendance-settings/saturday-off/${month}${workLocationId ? `?work_location_id=${workLocationId}` : ""}`),

  // Matrix devices: mode IN_OUT (separate IN / OUT readers) or SINGLE (one reader).
  listDevices: () => apiGet("/attendance-settings/devices"),
  updateDevice: (id, body) => apiPutJson(`/attendance-settings/devices/${id}`, body),
  recomputeAttendance: (dateFrom, dateTo) =>
    apiPostJson("/attendance/recompute", { date_from: dateFrom, date_to: dateTo }),
};
