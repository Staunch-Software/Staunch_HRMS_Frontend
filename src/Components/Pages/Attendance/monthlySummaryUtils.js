// Helpers for the Monthly Summary (processed month results per employee).
export const PROCESSED_SOURCES = ["BIOMETRIC", "MUSTER"];

export const previousMonth = () => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const monthLabel = (month) => {
  const [y, m] = (month || "").split("-");
  if (!y || !m) return month;
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

export const n = (value) => Number(value || 0);

export const FILTERS = [
  { value: "all", label: "All employees" },
  { value: "lop", label: "With LOP", test: (r) => r.lopDays > 0 },
  { value: "late", label: "With lates", test: (r) => n(r.totals.late_count) > 0 },
  { value: "permission", label: "With permission LOP", test: (r) => n(r.totals.permission_lop) > 0 },
  { value: "missing", label: "Missing punches", test: (r) => n(r.totals.missing_punch_days) > 0 },
  { value: "nodata", label: "No attendance data", test: (r) => !n(r.totals.days_with_data) },
  { value: "unsent", label: "Not sent / changed", test: (r) => r.status !== "SENT" },
];

// [label, isWarning] flags shown per employee.
export const rowFlags = (t) => {
  const flags = [];
  if (!n(t.days_with_data)) flags.push(["No data", true]);
  if (n(t.missing_punch_days)) flags.push([`Missing punch ${t.missing_punch_days}`, true]);
  if (n(t.upcoming_days)) flags.push([`Not evaluated ${t.upcoming_days}`, true]);
  if (n(t.worked_on_off_days)) flags.push([`Worked off day ${t.worked_on_off_days}`, false]);
  if (n(t.corrected_days)) flags.push([`Corrected ${t.corrected_days}`, false]);
  if (n(t.sandwich_days)) flags.push([`Sandwich ${t.sandwich_days}`, false]);
  return flags;
};

export const lateTitle = (t) =>
  n(t.chargeable_lates)
    ? `${t.chargeable_lates} late(s) beyond the ${t.free_lates} free ones` +
      (n(t.late_blocks) ? `: ${t.late_blocks} block(s) of ${t.late_block_size}, deducted as LOP` : ", deducted as LOP")
    : undefined;

// Group totals for the KPI tiles.
export const groupTotals = (results) =>
  results.reduce(
    (acc, r) => {
      const t = r.totals || {};
      acc.totalLop += r.lopDays;
      acc.lates += n(t.late_count);
      acc.lateLop += n(t.late_lop);
      acc.absent += n(t.absent_lop);
      acc.permissionLop += n(t.permission_lop);
      if (n(t.permission_lop) > 0) acc.permissionPeople += 1;
      if (r.lopDays > 0) acc.lopPeople += 1;
      if (r.status === "SENT") acc.sent += 1;
      if (r.changedSinceSent) acc.changed += 1;
      return acc;
    },
    { totalLop: 0, lates: 0, lateLop: 0, absent: 0, permissionLop: 0, permissionPeople: 0, lopPeople: 0, sent: 0, changed: 0 }
  );
