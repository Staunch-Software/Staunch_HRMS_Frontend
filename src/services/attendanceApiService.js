// src/services/attendanceApiService.js
import { apiGet, apiPostJson } from "./apiClient";

const query = (params) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const toDaily = (r) => ({
  id: r.id,
  employeeCode: r.employee_code,
  employeeId: r.employee_id,
  isMatched: r.is_matched,
  employeeName: r.employee_name,
  department: r.department,
  username: r.username,
  workDate: r.work_date,
  punchIn: r.punch_in,
  punchInSource: r.punch_in_source,
  punchOut: r.punch_out,
  punchOutSource: r.punch_out_source,
  workedMinutes: r.worked_minutes,
  punchCount: r.punch_count,
  isFallbackIn: r.is_fallback_in,
  isFallbackOut: r.is_fallback_out,
  isSinglePunch: r.is_single_punch,
});

const toPunch = (p) => ({
  id: p.id,
  employeeCode: p.employee_code,
  rawUserid: p.raw_userid,
  username: p.username,
  eventDatetime: p.event_datetime,
  eventDate: p.event_date,
  direction: p.direction,
  deviceName: p.device_name,
  receivedAt: p.received_at,
});

const toSyncRun = (s) => ({
  id: s.id,
  triggeredBy: s.triggered_by,
  dateFrom: s.date_from,
  dateTo: s.date_to,
  startedAt: s.started_at,
  finishedAt: s.finished_at,
  status: s.status,
  recordsFetched: s.records_fetched,
  recordsNew: s.records_new,
  daysRecomputed: s.days_recomputed,
  errorMessage: s.error_message,
});

export const attendanceApiService = {
  getDaily: async ({ dateFrom, dateTo, employeeCode } = {}) => {
    const data = await apiGet(
      `/attendance/daily${query({ date_from: dateFrom, date_to: dateTo, employee_code: employeeCode })}`
    );
    return (data || []).map(toDaily);
  },
  getPunches: async ({ workDate, employeeCode }) => {
    const data = await apiGet(
      `/attendance/punches${query({ work_date: workDate, employee_code: employeeCode })}`
    );
    return (data || []).map(toPunch);
  },
  getSyncRuns: async (limit = 20) => {
    const data = await apiGet(`/attendance/sync-runs${query({ limit })}`);
    return (data || []).map(toSyncRun);
  },
  syncNow: async ({ dateFrom, dateTo }) => {
    const data = await apiPostJson("/attendance/sync", { date_from: dateFrom, date_to: dateTo });
    return toSyncRun(data);
  },
  getMonthlySummary: async (month) => apiGet(`/attendance/monthly-summary${query({ month })}`),
};
