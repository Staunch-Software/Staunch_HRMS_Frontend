// One employee's processed month as a calendar, in a drawer over the Monthly
// Summary. Clicking a day opens the day correction dialog; after a save the
// employee is re-processed so the totals reflect the correction.
import React, { useCallback, useEffect, useState } from "react";
import styles from "./MonthlySummaryContent.module.css";
import Drawer from "../../../ui/Drawer";
import Alert from "../../../ui/Alert";
import Skeleton from "../../../ui/Skeleton";
import AttendanceMonthCalendar, { AttendanceLegend, DayDetail } from "./AttendanceMonthCalendar";
import AttendanceDayEditDialog from "./AttendanceDayEditDialog";
import MonthlyEmployeeTotals from "./MonthlyEmployeeTotals";
import { monthLabel } from "./monthlySummaryUtils";
import { attendanceApiService } from "../../../services/attendanceApiService";

const MonthlyEmployeeDetail = ({ row, month, payGroupId, onReprocessed, onClose }) => {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [editRow, setEditRow] = useState(null);
  const [busy, setBusy] = useState(false);
  const employeeId = row?.employeeId;

  const load = useCallback(async () => {
    if (!employeeId) return;
    setError("");
    try {
      const data = await attendanceApiService.getMonthDetail(employeeId, month);
      setDetail(data);
      setSelected((current) => (current ? data.days.find((d) => d.date === current.date) || null : null));
    } catch (err) {
      setError(err.message || "Could not load the days.");
    }
  }, [employeeId, month]);

  useEffect(() => {
    setDetail(null);
    setSelected(null);
    setEditRow(null);
    load();
  }, [load]);

  const openEdit = async (day) => {
    setSelected(day);
    let found = null;
    try {
      const rows = await attendanceApiService.getDaily({ dateFrom: day.date, dateTo: day.date, employeeCode: row.employeeCode });
      found = rows.find((r) => r.employeeId === row.employeeId && r.workDate === day.date) || null;
    } catch (err) {
      found = null;
    }
    setEditRow(
      found || {
        employeeId: row.employeeId,
        employeeCode: row.employeeCode,
        employeeName: row.employeeName,
        workDate: day.date,
        punchCount: 0,
        override: null,
      }
    );
  };

  const afterSave = async () => {
    setEditRow(null);
    setBusy(true);
    try {
      await attendanceApiService.processMonth({ month, payGroupId, employeeIds: [row.employeeId] });
      await load();
      if (onReprocessed) onReprocessed();
    } catch (err) {
      setError(err.message || "The correction was saved but re-processing failed; click Process.");
    } finally {
      setBusy(false);
    }
  };

  const warnings = detail?.warnings || [];
  const saturday = warnings.filter((w) => w.startsWith("Saturday off for"));
  const others = warnings.filter((w) => !w.startsWith("Saturday off for"));

  return (
    <Drawer
      open={Boolean(row)}
      onClose={onClose}
      closeOnEsc={!editRow}
      size="xl"
      title={row ? `${row.employeeName || row.employeeCode}` : ""}
      subtitle={row ? `${row.employeeCode}${row.department ? ` · ${row.department}` : ""} · ${monthLabel(month)}` : ""}
    >
      <div className={styles.detailBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        {!detail && !error && <Skeleton variant="rect" height={320} />}
        {detail && (
          <>
            <MonthlyEmployeeTotals totals={detail.totals || {}} busy={busy} />
            {saturday.length > 0 && <Alert tone="warning" title="Saturday off">{saturday.join(" ")}</Alert>}
            {others.length > 0 && <Alert tone="info">{others.join(" ")}</Alert>}
            <div>
              <AttendanceLegend />
              <AttendanceMonthCalendar days={detail.days} selectedDate={selected?.date} onSelect={openEdit} />
              <DayDetail day={selected} onEdit={openEdit} onClose={() => setSelected(null)} />
            </div>
          </>
        )}
      </div>
      {editRow && <AttendanceDayEditDialog row={editRow} onClose={() => setEditRow(null)} onSaved={afterSave} />}
    </Drawer>
  );
};

export default MonthlyEmployeeDetail;
