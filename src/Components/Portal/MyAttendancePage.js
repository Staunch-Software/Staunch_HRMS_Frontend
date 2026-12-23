import React, { useEffect, useState } from "react";
import { CalendarCheck, CalendarDays, Fingerprint, Timer, TrendingDown } from "lucide-react";
import styles from "./Portal.module.css";
import PageHeader, { Grid, Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import MyShifts from "./MyShifts";
import StatCard from "../../ui/StatCard";
import Alert from "../../ui/Alert";
import Skeleton from "../../ui/Skeleton";
import TextInput from "../../ui/TextInput";
import Button from "../../ui/Button";
import AttendanceMonthCalendar, {
  AttendanceLegend,
  DayDetail,
  fmtDays,
  lopParts,
} from "../Pages/Attendance/AttendanceMonthCalendar";
import { attendanceApiService } from "../../services/attendanceApiService";
import { todayIso } from "../../services/leaveApiService";

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const byCode = (map) =>
  Object.entries(map || {})
    .map(([code, days]) => `${code} ${fmtDays(days)}`)
    .join(", ");

// A past (or today's) day with a missing IN or OUT can be corrected by a missed-punch request.
const NO_PUNCH_NEEDED = ["OFF", "HOLIDAY", "LEAVE", "WFH", "NOT_EMPLOYED"];
const canRequestCorrection = (day) =>
  Boolean(day) && day.date <= todayIso() && !day.status_code && (!day.in || !day.out) &&
  (Boolean(day.in || day.out) || !NO_PUNCH_NEEDED.includes(day.status));

const MyAttendancePage = () => {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    setSelected(null);
    attendanceApiService
      .getMyAttendance(month)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message || "Could not load your attendance."));
    return () => {
      active = false;
    };
  }, [month]);

  const t = data?.totals || {};
  const lop = lopParts(t);
  const loading = !data && !error;

  return (
    <Page>
      <PageHeader
        subtitle="Your days as the attendance policy reads them: punches, leave, late marks and loss of pay. Select a day for details. Figures change if HR corrects your attendance before payroll."
        actions={
          <TextInput
            type="month"
            aria-label="Month"
            className={styles.month}
            value={month}
            max={thisMonth()}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
        }
      />
      {error && <Alert tone="danger" title="Could not load your attendance">{error}</Alert>}
      {!error && (
        <Grid min={200}>
          <StatCard loading={loading} icon={CalendarCheck} tone="success" label="Present" value={fmtDays(t.present_days)}
            footnote={`of ${t.working_days ?? "-"} working days${Number(t.wfh_days || 0) > 0 ? `, incl. ${fmtDays(t.wfh_days)} WFH` : ""}`} />
          <StatCard loading={loading} icon={CalendarDays} tone="info" label="Leave" value={fmtDays(t.paid_leave_days)}
            footnote={byCode(t.paid_leave_by_type) || "No paid leave"} />
          <StatCard loading={loading} icon={Timer} tone="warning" label="Late marks" value={t.late_count ?? "-"}
            footnote={`${t.free_lates ?? 0} free a month${t.late_block_size ? `, then LOP per block of ${t.late_block_size}` : ""}; loss of pay ${fmtDays(t.late_lop)} day(s)`} />
          <StatCard loading={loading} icon={TrendingDown} tone="danger" label="Loss of pay" value={fmtDays(t.total_lop)}
            footnote={lop.length ? lop.map(([label, v]) => `${label} ${fmtDays(v)}`).join(", ") : "None"} />
        </Grid>
      )}
      {data?.warnings?.length > 0 && <Alert tone="info">{data.warnings.join(" ")}</Alert>}
      {!error && (
        <Card title="Calendar" subtitle={new Date(`${month}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}>
          {loading ? (
            <Skeleton variant="rect" height={360} />
          ) : (
            <>
              <AttendanceLegend />
              <AttendanceMonthCalendar days={data.days} selectedDate={selected?.date} onSelect={setSelected} />
              <DayDetail
                day={selected}
                onClose={() => setSelected(null)}
                extraActions={
                  canRequestCorrection(selected) && (
                    <Button size="sm" variant="primary" iconLeft={Fingerprint} to={`/portal/missed-punch?date=${selected.date}`}>
                      Request correction
                    </Button>
                  )
                }
              />
            </>
          )}
        </Card>
      )}
      <MyShifts key={month} attendanceMonth={month} />
    </Page>
  );
};

export default MyAttendancePage;
