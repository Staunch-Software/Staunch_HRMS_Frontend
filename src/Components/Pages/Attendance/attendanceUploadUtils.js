// Shared helpers of the attendance upload flow (AttendanceUploadModal and its parts).
export const KINDS = [
  {
    value: "daily",
    label: "Daily corrections",
    hint: "Fix in/out times for specific employee-days (missed punch, biometric failure).",
  },
  {
    value: "muster",
    label: "Monthly muster",
    hint: "One row per employee, one column per day: P, A, HD, WO, H, OD or a leave code.",
  },
  {
    value: "site-monthly",
    label: "Site monthly days present",
    hint: "Days present, OT and LOP per site employee - written to the month's payroll inputs.",
  },
];

export const STATUS_LABEL = {
  MATCHED_BY_ID: "Matched by ID",
  MATCHED_BY_NAME: "Matched by name",
  AMBIGUOUS: "Ambiguous",
  UNMATCHED: "Unmatched",
};

export const STATUS_TONE = {
  MATCHED_BY_ID: "success",
  MATCHED_BY_NAME: "info",
  AMBIGUOUS: "warning",
  UNMATCHED: "danger",
};

export const AUTO_MATCHED = ["MATCHED_BY_ID", "MATCHED_BY_NAME"];

export const pct = (score) => (score === null || score === undefined ? "" : ` ${Math.round(score * 100)}%`);
export const num = (v) =>
  v === null || v === undefined ? "-" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const identity = (row) => `${row.excelId || ""}|${(row.excelName || "").toLowerCase()}`;
const hasRowErrors = (row) => row.errors.length > row.employeeErrors.length;

export const rowState = (row, decision) => {
  if (decision?.skip) return "skipped";
  if (hasRowErrors(row)) return "blocked";
  if (decision?.employeeId) return "ready";
  if (!AUTO_MATCHED.includes(row.matchStatus)) return "review";
  return row.errors.length ? "blocked" : "ready";
};
