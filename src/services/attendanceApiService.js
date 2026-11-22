// src/services/attendanceApiService.js
import {
  apiDelete,
  apiGet,
  apiGetBlob,
  apiPostForm,
  apiPostJson,
  apiPutJson,
  triggerBlobDownload,
} from "./apiClient";

const query = (params) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const toOverride = (o) =>
  o
    ? {
        id: o.id,
        kind: o.kind,
        source: o.source,
        punchIn: o.punch_in,
        punchOut: o.punch_out,
        statusCode: o.status_code,
        leaveTypeCode: o.leave_type_code,
        half: o.half,
        reason: o.reason,
        createdBy: o.created_by,
        createdAt: o.created_at,
        employeeId: o.employee_id,
        employeeCode: o.employee_code,
        workDate: o.work_date,
        importBatchId: o.import_batch_id,
        isActive: o.is_active,
        deactivatedAt: o.deactivated_at,
        deactivatedBy: o.deactivated_by,
      }
    : null;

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
  entryDevice: r.entry_device,
  exitDevice: r.exit_device,
  isFallbackIn: r.is_fallback_in,
  isFallbackOut: r.is_fallback_out,
  isSinglePunch: r.is_single_punch,
  matrixPunchIn: r.matrix_punch_in,
  matrixPunchOut: r.matrix_punch_out,
  override: toOverride(r.override),
  isOverrideOnly: Boolean(r.is_override_only),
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

export const toSyncStatus = (s) =>
  s && {
    coveredThrough: s.covered_through,
    expectedThrough: s.expected_through,
    stale: Boolean(s.stale),
    lastSuccessAt: s.last_success_at,
    lastRunStatus: s.last_run_status,
    running: Boolean(s.running),
    missingFrom: s.missing_from,
    missingDates: s.missing_dates || [],
    syncFrom: s.sync_from,
    syncTo: s.sync_to,
  };

const toImportRow = (r) => ({
  rowNumber: r.row_number,
  excelId: r.excel_id,
  excelName: r.excel_name,
  matchStatus: r.match_status,
  score: r.score,
  employee: r.employee,
  candidates: (r.candidates || []).map((c) => ({
    employeeId: c.employee_id,
    employeeCode: c.employee_code,
    name: c.name,
    score: c.score,
    status: c.status,
  })),
  errors: r.errors || [],
  employeeErrors: r.employee_errors || [],
  warnings: r.warnings || [],
  data: r.data || {},
});

const toImportPreview = (p) => ({
  batchId: p.batch_id,
  kind: p.kind,
  month: p.month,
  sheet: p.sheet,
  summary: {
    total: p.summary.total,
    matchedById: p.summary.matched_by_id,
    matchedByName: p.summary.matched_by_name,
    ambiguous: p.summary.ambiguous,
    unmatched: p.summary.unmatched,
    errors: p.summary.errors,
    warnings: p.summary.warnings,
    blankRows: p.summary.blank_rows,
  },
  warnings: p.warnings || [],
  rows: (p.rows || []).map(toImportRow),
});

const toImportResult = (r) => ({
  batchId: r.batch_id,
  kind: r.kind,
  month: r.month,
  committedRows: r.committed_rows,
  overridesCreated: r.overrides_created,
  overridesReplaced: r.overrides_replaced,
  overridesUnchanged: r.overrides_unchanged,
  inputsCreated: r.inputs_created,
  inputsUpdated: r.inputs_updated,
  inputsUnchanged: r.inputs_unchanged,
  skipped: (r.skipped || []).map((s) => ({
    rowNumber: s.row_number,
    excelId: s.excel_id,
    excelName: s.excel_name,
    reason: s.reason,
  })),
});

// Monthly processing. Day counts arrive as strings ("0.5"); totals and
// days keep the API's snake_case keys inside (they are data, rendered as-is).
const toMonthRow = (r) => ({
  employeeId: r.employee_id,
  employeeCode: r.employee_code,
  employeeName: r.employee_name,
  department: r.department,
  status: r.status,
  changedSinceSent: Boolean(r.changed_since_sent),
  lopDays: Number(r.lop_days),
  presentDays: Number(r.present_days),
  paidLeaveDays: Number(r.paid_leave_days),
  totals: r.totals || {},
  warnings: r.warnings || [],
  processedAt: r.processed_at,
  processedBy: r.processed_by,
  sentAt: r.sent_at,
  sentBy: r.sent_by,
});

const toMonthList = (m) => ({
  month: m.month,
  dateFrom: m.date_from,
  dateTo: m.date_to,
  payGroupId: m.pay_group_id,
  payGroupCode: m.pay_group_code,
  payGroupName: m.pay_group_name,
  calcModel: m.calc_model,
  attendanceSource: m.attendance_source,
  results: (m.results || []).map(toMonthRow),
  warnings: m.warnings || [],
  saturdayOffWarnings: m.saturday_off_warnings || [],
  employeesInScope: m.employees_in_scope,
  notProcessed: m.not_processed || [],
  noDataEmployees: m.no_data_employees || [],
  missingPunchDays: m.missing_punch_days || 0,
  unmatchedPunchCodes: m.unmatched_punch_codes || [],
  totalLop: Number(m.total_lop || 0),
  uncoveredSyncDates: m.uncovered_sync_dates || [],
  unsettledFrom: m.unsettled_from || null,
  lateUploadHoldDays: m.late_upload_hold_days || 0,
  processed: m.processed,
});

const toMonthDetail = (m) => ({
  employeeId: m.employee_id,
  employeeCode: m.employee_code,
  employeeName: m.employee_name,
  month: m.month,
  dateFrom: m.date_from,
  dateTo: m.date_to,
  status: m.status,
  changedSinceSent: Boolean(m.changed_since_sent),
  payGroupId: m.pay_group_id,
  totals: m.totals || {},
  days: m.days || [],
  warnings: m.warnings || [],
  processedAt: m.processed_at,
  sentAt: m.sent_at,
});

// Upload kinds as used in the URL: daily | muster | site-monthly.
const importPath = (kind) => `/attendance/import/${kind}`;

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
  getSyncStatus: async () => toSyncStatus(await apiGet("/attendance/sync-status")),
  // Syncs from the last fully covered day to today (server chunks it into 31-day runs).
  catchUpSync: async () => {
    const data = await apiPostJson("/attendance/sync/catch-up", {});
    return { runs: (data.runs || []).map(toSyncRun), status: toSyncStatus(data.status) };
  },
  getMonthlySummary: async (month) => apiGet(`/attendance/monthly-summary${query({ month })}`),

  // Manual day corrections. body: { kind: "TIMES"|"STATUS", punchIn, punchOut ("HH:MM"),
  // statusCode, leaveTypeCode, half, reason }.
  saveDayOverride: async (employeeId, workDate, body) => {
    const data = await apiPutJson(`/attendance/daily/${employeeId}/${workDate}`, {
      kind: body.kind,
      punch_in: body.punchIn || null,
      punch_out: body.punchOut || null,
      status_code: body.statusCode || null,
      leave_type_code: body.leaveTypeCode || null,
      half: body.half || "FULL",
      reason: body.reason,
    });
    return toOverride(data);
  },
  revertDayOverride: async (employeeId, workDate) =>
    toOverride(await apiDelete(`/attendance/daily/${employeeId}/${workDate}`)),
  getOverrides: async ({ employeeId, dateFrom, dateTo, activeOnly } = {}) => {
    const data = await apiGet(
      `/attendance/overrides${query({
        employee_id: employeeId,
        date_from: dateFrom,
        date_to: dateTo,
        active_only: activeOnly ? "true" : undefined,
      })}`
    );
    return (data || []).map(toOverride);
  },

  // Attendance uploads.
  downloadImportTemplate: async (kind, month) => {
    const { blob, filename } = await apiGetBlob(
      `${importPath(kind)}/template${query({ month })}`,
      `attendance_${kind}_${month}.xlsx`
    );
    triggerBlobDownload(blob, filename);
  },
  previewImport: async (kind, file, month) => {
    const form = new FormData();
    form.append("file", file);
    form.append("month", month);
    return toImportPreview(await apiPostForm(`${importPath(kind)}/preview`, form));
  },
  // decisions: [{ rowNumber, employeeId } | { rowNumber, skip: true }]
  commitImport: async (kind, batchId, decisions = []) => {
    const data = await apiPostJson(`${importPath(kind)}/commit`, {
      batch_id: batchId,
      decisions: decisions.map((d) =>
        d.skip ? { row_number: d.rowNumber, skip: true } : { row_number: d.rowNumber, employee_id: d.employeeId }
      ),
    });
    return toImportResult(data);
  },

  // Monthly attendance processing (HR).
  processMonth: async ({ month, payGroupId, employeeIds }) =>
    toMonthList(
      await apiPostJson("/attendance/monthly/process", {
        month,
        pay_group_id: Number(payGroupId),
        employee_ids: employeeIds || null,
      })
    ),
  getMonthResults: async ({ month, payGroupId }) =>
    toMonthList(await apiGet(`/attendance/monthly${query({ month, pay_group_id: payGroupId })}`)),
  getMonthDetail: async (employeeId, month) =>
    toMonthDetail(await apiGet(`/attendance/monthly/${employeeId}${query({ month })}`)),
  // Rejects with err.detail.locked_employees when the period's inputs are Locked (409).
  sendToPayroll: async ({ month, payGroupId, employeeIds }) => {
    const r = await apiPostJson("/attendance/monthly/send-to-payroll", {
      month,
      pay_group_id: Number(payGroupId),
      employee_ids: employeeIds || null,
    });
    return {
      month: r.month,
      sent: r.sent,
      totalLop: Number(r.total_lop),
      inputsCreated: r.inputs_created,
      inputsUpdated: r.inputs_updated,
      ledgerRows: r.ledger_rows,
    };
  },

  // Employee portal: own month, resolved on the fly.
  getMyAttendance: async (month) => {
    const m = await apiGet(`/me/attendance${query({ month })}`);
    return { ...toMonthDetail({ ...m, employee_id: null }), employeeCode: m.employee_code };
  },
};
