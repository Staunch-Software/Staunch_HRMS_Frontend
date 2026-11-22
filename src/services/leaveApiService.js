// src/services/leaveApiService.js
// Leave and permission workflow: HR administration (leaveApiService.hr) and
// employee self-service / manager approvals (leaveApiService.me).
import { apiDelete, apiGet, apiPostJson, apiPutJson } from "./apiClient";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const withComment = (comment) => ({ comment: comment || null });

export const leaveApiService = {
  hr: {
    listLeaveTypes: () => apiGet("/leave-types"),
    createLeaveType: (data) => apiPostJson("/leave-types", data),
    updateLeaveType: (id, data) => apiPutJson(`/leave-types/${id}`, data),
    deleteLeaveType: (id) => apiDelete(`/leave-types/${id}`),

    listLeave: (filters) => apiGet(`/leave-applications${query(filters)}`),
    previewLeave: (params) => apiGet(`/leave-applications/preview${query(params)}`),
    recordLeave: (data) => apiPostJson("/leave-applications", data),
    approveLeave: (id, comment) => apiPostJson(`/leave-applications/${id}/approve`, withComment(comment)),
    rejectLeave: (id, comment) => apiPostJson(`/leave-applications/${id}/reject`, withComment(comment)),
    cancelLeave: (id, comment) => apiPostJson(`/leave-applications/${id}/cancel`, withComment(comment)),

    listPermissions: (filters) => apiGet(`/permissions${query(filters)}`),
    permissionAllowance: (employeeId, date) =>
      apiGet(`/permissions/allowance${query({ employee_id: employeeId, date })}`),
    recordPermission: (data) => apiPostJson("/permissions", data),
    approvePermission: (id, comment) => apiPostJson(`/permissions/${id}/approve`, withComment(comment)),
    rejectPermission: (id, comment) => apiPostJson(`/permissions/${id}/reject`, withComment(comment)),
    cancelPermission: (id, comment) => apiPostJson(`/permissions/${id}/cancel`, withComment(comment)),

    listBalances: (filters) => apiGet(`/leave-balances${query(filters)}`),
    ledger: (employeeId, year) => apiGet(`/leave-balances/ledger${query({ employee_id: employeeId, year })}`),
    adjustBalance: (data) => apiPostJson("/leave-balances/adjust", data),
    runCredit: (data) => apiPostJson("/leave-balances/credit-run", data),
    runMonthlyCredit: (year, month) => apiPostJson("/leave-balances/credit-month", { year, month }),
    runCreditCatchUp: (year) => apiPostJson("/leave-balances/credit-catch-up", { year: year || null }),

    listEmployees: () => apiGet("/employees"),

    pendingCounts: () => apiGet("/leave/pending-counts"),
    approvalSettings: () => apiGet("/settings/approvals"),
    saveApprovalSettings: (data) => apiPutJson("/settings/approvals", data),
  },

  me: {
    leaveTypes: () => apiGet("/me/leave-types"),
    leaveRules: () => apiGet("/me/leave-rules"),
    balances: (year) => apiGet(`/me/balances${query({ year })}`),
    holidays: (year) => apiGet(`/me/holidays${query({ year })}`),
    previewLeave: ({ leaveTypeId, from, fromHalf, to, toHalf }) =>
      apiGet(`/me/leave-days-preview${query({ type: leaveTypeId, from, from_half: fromHalf, to, to_half: toHalf })}`),

    leaveApplications: () => apiGet("/me/leave-applications"),
    applyLeave: (data) => apiPostJson("/me/leave-applications", data),
    cancelLeave: (id) => apiPostJson(`/me/leave-applications/${id}/cancel`, {}),

    permissions: () => apiGet("/me/permissions"),
    permissionAllowance: (date) => apiGet(`/me/permission-allowance${query({ date })}`),
    applyPermission: (data) => apiPostJson("/me/permissions", data),
    cancelPermission: (id) => apiPostJson(`/me/permissions/${id}/cancel`, {}),

    approvals: () => apiGet("/me/approvals"),
    decideLeave: (id, approve, comment) =>
      apiPostJson(`/me/approvals/leave/${id}/${approve ? "approve" : "reject"}`, withComment(comment)),
    decidePermission: (id, approve, comment) =>
      apiPostJson(`/me/approvals/permission/${id}/${approve ? "approve" : "reject"}`, withComment(comment)),
  },
};

export const HALF_OPTIONS = [
  { value: "FULL", label: "Full day" },
  { value: "FIRST_HALF", label: "First half" },
  { value: "SECOND_HALF", label: "Second half" },
];

export const STATUS_LABELS = {
  PENDING_MANAGER: "Pending (manager)",
  PENDING_HR: "Pending (HR)",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-16" -> "16 Nov 2026" without timezone shifts.
export const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return y && m && d ? `${d} ${MONTHS[parseInt(m, 10) - 1]} ${y}` : String(iso);
};

export const formatTime = (value) => (value ? String(value).slice(0, 5) : "");

export const formatDays = (value) => {
  const n = Number(value);
  if (Number.isNaN(n)) return "";
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
};

const HALF_SHORT = { FIRST_HALF: "1st half", SECOND_HALF: "2nd half" };

export const describeLeaveRange = (a) => {
  const fromHalf = HALF_SHORT[a.from_half];
  const toHalf = HALF_SHORT[a.to_half];
  if (a.from_date === a.to_date) {
    return `${formatDate(a.from_date)}${fromHalf ? ` (${fromHalf})` : ""}`;
  }
  return `${formatDate(a.from_date)}${fromHalf ? ` (${fromHalf})` : ""} - ${formatDate(a.to_date)}${
    toHalf ? ` (${toHalf})` : ""
  }`;
};

export const todayIso = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const addDaysIso = (iso, days) => {
  const [y, m, d] = iso.split("-").map((v) => parseInt(v, 10));
  const date = new Date(y, m - 1, d + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const minutesBetween = (from, to) => {
  if (!from || !to) return 0;
  const [fh, fm] = from.split(":").map(Number);
  const [th, tm] = to.split(":").map(Number);
  return th * 60 + tm - (fh * 60 + fm);
};
