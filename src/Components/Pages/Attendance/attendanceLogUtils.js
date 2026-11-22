// Helpers for the HR attendance log (daily rows from attendanceApiService.getDaily).
import { SOURCE_LABELS, STATUS_OPTIONS as DAY_STATUS_OPTIONS } from "./attendanceDayConstants";

export const STATUS_FILTERS = [
  { value: "complete", label: "Complete (IN + OUT)" },
  { value: "no_out", label: "No OUT recorded" },
  { value: "single", label: "Single punch" },
  { value: "unmatched", label: "Unmatched employee" },
  { value: "corrected", label: "Corrected by HR" },
];

export const toIsoDate = (date) => {
  const d = new Date(date);
  const safe = isNaN(d.getTime()) ? new Date() : d;
  return `${safe.getFullYear()}-${String(safe.getMonth() + 1).padStart(2, "0")}-${String(safe.getDate()).padStart(2, "0")}`;
};

// Punch times are naive local (IST) datetimes from the device, e.g.
// "2026-10-29T09:01:00" - read HH:MM straight from the string so no
// timezone conversion can shift them.
export const hhmm = (value) => {
  if (!value) return null;
  const match = /T(\d{2}):(\d{2})/.exec(value);
  return match ? `${match[1]}:${match[2]}` : value;
};

// "HH:MM:SS" of a punch datetime or a policy time, for comparisons.
const clock = (value) => {
  const match = /(\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(value || "").split("T").pop());
  return match ? `${match[1]}:${match[2]}:${match[3] || "00"}` : null;
};

export const formatWorked = (minutes) => {
  if (minutes === null || minutes === undefined) return "-";
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

// Sync-run timestamps are timezone-aware (UTC) - show them in local time.
export const formatSyncTime = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  });
};

const DAY_STATUS_LABELS = Object.fromEntries(DAY_STATUS_OPTIONS.map((o) => [o.value, o.label]));
const HALF_LABELS = { FIRST_HALF: "1st half", SECOND_HALF: "2nd half" };
const DAY_STATUS_TONES = { A: "danger", P: "success", OD: "success", HD: "warning", LEAVE: "info" };

export const overrideTitle = (o) =>
  [SOURCE_LABELS[o.source] || o.source, o.createdBy ? `by ${o.createdBy}` : "", o.reason ? `- ${o.reason}` : ""]
    .filter(Boolean)
    .join(" ");

const dayStatusBadge = (o) => {
  let label =
    o.statusCode === "LEAVE"
      ? `Leave${o.leaveTypeCode ? ` (${o.leaveTypeCode})` : ""}`
      : `${DAY_STATUS_LABELS[o.statusCode] || o.statusCode}${o.leaveTypeCode ? ` + ${o.leaveTypeCode}` : ""}`;
  if (HALF_LABELS[o.half]) label += `, ${HALF_LABELS[o.half]}`;
  return { key: "day_status", label, tone: DAY_STATUS_TONES[o.statusCode] || "neutral" };
};

export const statusBadges = (row) => {
  const badges = [];
  const o = row.override;
  if (!row.isMatched) badges.push({ key: "unmatched", label: "Unmatched employee", tone: "danger" });
  if (o && o.kind === "STATUS") {
    badges.push(dayStatusBadge(o));
  } else {
    if (row.isSinglePunch) badges.push({ key: "single", label: "Single punch", tone: "danger" });
    if (row.isFallbackOut) badges.push({ key: "no_out", label: "No OUT recorded", tone: "warning" });
    if (row.isFallbackIn) badges.push({ key: "no_in", label: "No IN recorded", tone: "warning" });
    if (!row.isSinglePunch && !row.isFallbackOut && !row.isFallbackIn) {
      badges.push({ key: "complete", label: "Present", tone: "success" });
    }
  }
  if (o) badges.push({ key: "corrected", label: "Corrected", tone: "info", title: overrideTitle(o) });
  return badges;
};

export const matchesStatus = (row, status) => {
  switch (status) {
    case "complete": return !row.isSinglePunch && !row.isFallbackOut && !row.isFallbackIn;
    case "no_out": return row.isFallbackOut;
    case "single": return row.isSinglePunch;
    case "unmatched": return !row.isMatched;
    case "corrected": return Boolean(row.override);
    default: return true;
  }
};

export const rowKey = (row) => `${row.employeeCode}|${row.workDate}`;

const PRESENT_CODES = ["P", "OD", "HD"];

// KPI figures for the loaded range. Late follows the dashboard rule: the
// (corrected) in time is after the default policy's grace time.
export const computeLogStats = (rows, grace) => {
  const graceClock = clock(grace);
  const stats = { present: 0, late: 0, missingOut: 0, lastPunchOut: 0, corrected: 0 };
  rows.forEach((r) => {
    if (r.override) stats.corrected += 1;
    if (r.override?.kind === "STATUS") {
      if (PRESENT_CODES.includes(r.override.statusCode)) stats.present += 1;
      return;
    }
    if (r.punchIn || r.punchOut) stats.present += 1;
    if (r.isSinglePunch) stats.missingOut += 1;
    else if (r.isFallbackOut) stats.lastPunchOut += 1;
    if (graceClock && r.punchIn && clock(r.punchIn) > graceClock) stats.late += 1;
  });
  return stats;
};
