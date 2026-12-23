import React from "react";
import { CalendarDays, Hourglass, Timer, UserCheck, Users, Wallet } from "lucide-react";
import styles from "../Dashboard.module.css";
import { isPathHidden } from "../../../services/siteService";
import StatCard from "../../../ui/StatCard";
import { formatCurrency, formatDate, formatNumber } from "../../../ui/format";

// Month-on-month change in net pay, rounded to one decimal (null when not comparable).
const netTrend = (trend) => {
  const withData = (trend || []).filter((p) => p.net > 0);
  if (withData.length < 2) return null;
  const [prev, last] = withData.slice(-2);
  return Math.round(((last.net - prev.net) / prev.net) * 1000) / 10;
};

const DashboardStats = ({ data, loading, site }) => {
  const att = data?.attendance_today;
  const pending = data?.pending_approvals;
  const payroll = data?.payroll_summary;
  const largest = (data?.headcount?.by_department || []).find((d) => d.department !== "Others" && d.department !== "Unassigned");
  const attendanceDay = att && !att.is_today ? ` · ${formatDate(att.date, "short")}` : "";
  const trend = netTrend(data?.payroll_trend);

  return (
    <div className={styles.stats}>
      {!isPathHidden("/app/employee", site) && <StatCard
        loading={loading}
        icon={Users}
        tone="primary"
        label="Headcount"
        value={formatNumber(data?.headcount?.active ?? 0)}
        footnote={largest ? `${largest.count} in ${largest.department}` : "Active employees"}
        to="/app/employee"
      />}
      {!isPathHidden("/app/attendance/attendance-log", site) && <StatCard
        loading={loading}
        icon={UserCheck}
        tone="success"
        label="Attendance"
        value={att?.percent === null || att?.percent === undefined ? "-" : `${Math.round(att.percent)}%`}
        progress={att?.percent ?? undefined}
        progressLabel={null}
        footnote={att?.has_data ? `${att.present} of ${att.expected} present${attendanceDay}` : "No attendance data yet"}
        to="/app/attendance/attendance-log"
      />}
      {!isPathHidden("/app/leave/register", site) && <StatCard
        loading={loading}
        icon={CalendarDays}
        tone="info"
        label="On leave today"
        value={formatNumber(data?.on_leave_today ?? 0)}
        footnote="Including half days"
        to="/app/leave/register"
      />}
      {!isPathHidden("/app/leave/requests", site) && <StatCard
        loading={loading}
        icon={Hourglass}
        tone="warning"
        label="Approvals due"
        value={formatNumber(pending?.total ?? 0)}
        footnote={pending ? `${pending.leave} leave · ${pending.permission} permission` : null}
        to="/app/leave/requests"
      />}
      {!isPathHidden("/app/payroll/run-payroll", site) && <StatCard
        loading={loading}
        icon={Wallet}
        tone="primary"
        label="Net payroll"
        value={payroll ? formatCurrency(payroll.net, { compact: true }) : "-"}
        trend={trend !== null ? { value: trend, label: "vs prev." } : undefined}
        footnote={payroll ? `${payroll.label} · ${formatNumber(payroll.employees_paid)} paid` : "No payroll run yet"}
        to="/app/payroll/run-payroll"
      />}
      {!isPathHidden("/app/attendance/attendance-log", site) && <StatCard
        loading={loading}
        icon={Timer}
        tone="danger"
        label={att?.has_data && !att.is_today ? "Late arrivals" : "Late today"}
        value={formatNumber(att?.late ?? 0)}
        footnote={att?.late_after ? `After ${att.late_after}${attendanceDay}` : null}
        to="/app/attendance/attendance-log"
      />}
    </div>
  );
};

export default DashboardStats;
