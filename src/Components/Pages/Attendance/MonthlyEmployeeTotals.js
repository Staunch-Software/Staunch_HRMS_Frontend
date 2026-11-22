// Month totals of one employee (top of the Monthly Summary drawer).
import React from "react";
import styles from "./MonthlySummaryContent.module.css";
import KeyValue from "../../../ui/KeyValue";
import { fmtDays, lopParts } from "./attendanceCalendarUtils";

const byCode = (map) =>
  Object.entries(map || {})
    .map(([code, days]) => `${code} ${fmtDays(days)}`)
    .join(", ");

const MonthlyEmployeeTotals = ({ totals: t, busy }) => {
  const lop = lopParts(t);
  const items = [
    { label: "Working days", value: `${t.working_days} of ${t.calendar_days}` },
    { label: "Present", value: `${fmtDays(t.present_days)}${Number(t.wfh_days || 0) > 0 ? ` (incl. ${fmtDays(t.wfh_days)} WFH)` : ""}` },
    {
      label: "Paid leave",
      value: `${fmtDays(t.paid_leave_days)}${byCode(t.paid_leave_by_type) ? ` (${byCode(t.paid_leave_by_type)})` : ""}`,
    },
    {
      label: "Lates",
      value: `${t.late_count} (${t.free_lates} free)${t.late_blocks ? ` · ${t.late_blocks} block(s) of ${t.late_block_size}` : ""} · late LOP ${fmtDays(t.late_lop)}`,
    },
    Number(t.permission_lop || 0) > 0 && {
      label: "Permission LOP",
      value: `${fmtDays(t.permission_lop)} (${t.permission_lop_days} day(s))`,
    },
    byCode(t.override_leave_debits) && { label: "Leave from corrections", value: byCode(t.override_leave_debits) },
    byCode(t.sandwich_debits) && { label: "Sandwich debits", value: byCode(t.sandwich_debits) },
    {
      label: "Total LOP",
      value: (
        <>
          <strong className={styles.lop}>{fmtDays(t.total_lop)}</strong>
          {lop.length > 0 && (
            <span className={styles.muted}> ({lop.map(([label, v]) => `${label} ${fmtDays(v)}`).join(", ")})</span>
          )}
        </>
      ),
    },
  ].filter(Boolean);

  return (
    <div className={styles.totals}>
      <KeyValue items={items} columns={4} className={styles.totalsGrid} />
      {busy && <p className={styles.muted}>Re-processing...</p>}
    </div>
  );
};

export default MonthlyEmployeeTotals;
