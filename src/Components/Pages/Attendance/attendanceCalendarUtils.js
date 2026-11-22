// Labels and formatters for resolved attendance days (monthly processing output).
export const STATUS_LABELS = {
  PRESENT: "Present",
  WFH: "Work from home",
  LATE: "Late",
  HALF_DAY: "Half day",
  LEAVE: "Leave",
  OFF: "Week off",
  HOLIDAY: "Holiday",
  ABSENT: "Absent",
  NOT_EMPLOYED: "Not employed",
  UPCOMING: "Upcoming",
  NO_DATA: "No punches (check holiday)",
};

export const FLAG_LABELS = {
  LATE: "Late",
  LATE_EXCUSED: "Late (permission)",
  LATE_CHARGED: "Late (LOP)",
  LATE_BLOCK_START: "Starts a late LOP block",
  WFH: "Work from home",
  PERMISSION_LOP: "Permission LOP",
  MISSING_OUT: "Missing OUT",
  MISSING_IN: "Missing IN",
  WORKED_ON_OFF: "Worked on off day",
  CORRECTED: "Corrected by HR",
  SANDWICH: "Sandwich",
  AWAITING_UPLOAD: "Awaiting device upload",
};

export const LOP_REASON_LABELS = {
  ABSENT: "Absent",
  PERMISSION: "Permission",
  MISSING_PUNCH: "Missing punch",
  NOT_EMPLOYED: "Not employed",
  UNPAID_LEAVE: "Unpaid leave",
  NOTICE_LEAVE: "Leave in notice period",
  NO_BALANCE: "No leave balance",
};

export const SOURCE_LABELS = {
  MANUAL: "Manual edit", UPLOAD_DAILY: "Daily upload", UPLOAD_MUSTER: "Muster upload", REGULARIZATION: "Missed-punch request",
};
export const HALF_SHORT = { FIRST_HALF: "1st half", SECOND_HALF: "2nd half" };

export const fmtDays = (value) => {
  const n = Number(value || 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
};

// Non-zero LOP components of month totals, as [label, value].
export const lopParts = (totals = {}) =>
  [
    ["Absent", totals.absent_lop],
    ["Permission", totals.permission_lop],
    ["Missing punch", totals.missing_punch_lop],
    ["Late marks", totals.late_lop],
    ["Not employed", totals.not_employed_days],
    ["Unpaid leave", totals.unpaid_leave_lop],
    ["Leave in notice period", totals.notice_leave_lop],
    ["No leave balance", totals.no_balance_lop],
  ].filter(([, value]) => Number(value || 0) > 0);

export const fmtMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return "-";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
};

export const formatLongDate = (iso) => {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
};

export const leaveText = (day) =>
  (day.leave || []).map((p) => `${p.code}${Number(p.days) < 1 ? " ½" : ""}`).join(" + ");

export const cellLabel = (day) => {
  if (day.status === "HOLIDAY" && day.holiday_name) return day.holiday_name;
  if (day.status === "LEAVE") return leaveText(day) || "Leave";
  if (day.status === "HALF_DAY" && (day.leave || []).length) return `½ + ${leaveText(day)}`;
  if (day.status === "PRESENT" && (day.flags || []).includes("AWAITING_UPLOAD")) return "Awaiting upload";
  if (day.status !== "WFH" && Number(day.wfh || 0) > 0) return `${STATUS_LABELS[day.status] || day.status} (½ WFH)`;
  return STATUS_LABELS[day.status] || day.status;
};
