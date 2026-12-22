import { formatCurrency, formatDate, formatTime } from "../../../../ui";

export const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_APPROVAL", label: "Pending approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const BASIS_OPTIONS = [
  { value: "BASIC_DA_26", label: "Basic + DA ÷ 26" },
  { value: "GROSS_30", label: "Gross ÷ 30" },
];

export const basisLabel = (value) => BASIS_OPTIONS.find((o) => o.value === value)?.label || value;

export const EDITABLE = [null, undefined, "DRAFT", "PENDING_APPROVAL"];

export const formatDateTime = (value) => (value ? `${formatDate(value)}, ${formatTime(value)}` : "");

export const netLabel = (net) =>
  Number(net) < 0 ? `${formatCurrency(Math.abs(Number(net)))} recoverable from employee` : formatCurrency(net);

export const blankForm = () => ({
  employeeId: null,
  resignationDate: "",
  lastWorkingDay: "",
  noticePeriodDays: "",
  waived: false,
  waiverReason: "",
  lopDays: "",
  basicDaOverride: "",
  grossOverride: "",
  remarks: "",
});

const str = (v) => (v === null || v === undefined ? "" : String(v));

export const formFromSettlement = (s) => ({
  employeeId: s.employee_id,
  resignationDate: s.resignation_date || "",
  lastWorkingDay: s.last_working_day || "",
  noticePeriodDays: str(s.notice_period_days),
  waived: Boolean(s.notice_recovery_waived),
  waiverReason: s.waiver_reason || "",
  lopDays: s.lop_source === "HR" ? str(s.lop_days) : "",
  basicDaOverride: str(s.monthly_basic_da_override),
  grossOverride: str(s.monthly_gross_override),
  remarks: s.remarks || "",
});

// An approved resignation (when present) wins over the employee-record defaults.
export const formFromDefaults = (d) => {
  const r = d.resignation;
  const noticeDays = r && r.notice_period_days !== null && r.notice_period_days !== undefined ? r.notice_period_days : d.default_notice_days;
  return {
    ...blankForm(),
    employeeId: d.employee_id,
    resignationDate: (r && r.resignation_date) || d.notice_start_date || "",
    lastWorkingDay: (r && r.last_working_day) || d.date_of_leaving || "",
    noticePeriodDays: str(noticeDays),
  };
};

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export const toInput = (form, { withEmployee = true } = {}) => {
  const body = {
    resignation_date: form.resignationDate || null,
    last_working_day: form.lastWorkingDay,
    notice_period_days: num(form.noticePeriodDays) === null ? null : Math.round(num(form.noticePeriodDays)),
    notice_recovery_waived: Boolean(form.waived),
    waiver_reason: form.waived ? form.waiverReason.trim() || null : null,
    lop_days: num(form.lopDays),
    monthly_basic_da_override: num(form.basicDaOverride),
    monthly_gross_override: num(form.grossOverride),
    remarks: form.remarks.trim() || null,
  };
  if (withEmployee) body.employee_id = form.employeeId;
  return body;
};

export const sameForm = (a, b) => JSON.stringify(a) === JSON.stringify(b);
