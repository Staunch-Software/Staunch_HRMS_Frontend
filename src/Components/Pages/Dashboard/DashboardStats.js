import React from "react";
import { CalendarDays, Hourglass, Timer, UserCheck, Users, Wallet } from "lucide-react";
import styles from "../Dashboard.module.css";
import StatCard from "../../../ui/StatCard";
import { formatCurrency, formatDate, formatNumber } from "../../../ui/format";

// Month-on-month change in net pay, rounded to one decimal (null when not comparable).
const netTrend = (trend) => {
  const withData = (trend || []).filter((p) => p.net > 0);
  if (withData.length < 2) return null;
  const [prev, last] = withData.slice(-2);
  return Math.round(((last.net - prev.net) / prev.net) * 1000) / 10;
};

const DashboardStats = ({ data, loading }) => {
  const att = data?.attendance_today;
  const pending = data?.pending_approvals;
  const payroll = data?.payroll_summary;
  const largest = (data?.headcount?.by_department || []).find((d) => d.department !== "Others" && d.department !== "Unassigned");
  const attendanceDay = att && !att.is_today ? ` · ${formatDate(att.date, "short")}` : "";
  const trend = netTrend(data?.payroll_trend);

  return (
    <div className={styles.stats}>
      <StatCard
        loading={loading}
        icon={Users}
        tone="primary"
        label="Headcount"
        value={formatNumber(data?.headcount?.active ?? 0)}
        footnote={largest ? `Largest team: ${largest.department} (${largest.count})` : "Active employees"}
        to="/app/employee"
      />
      <StatCard
        loading={loading}
        icon={UserCheck}
        tone="success"
        label="Attendance today"
        value={att?.percent === null || att?.percent === undefined ? "-" : `${Math.round(att.percent)}%`}
        progress={att?.percent ?? undefined}
        progressLabel={null}
        footnote={att?.has_data ? `${att.present} of ${att.expected} present${attendanceDay}` : "No attendance data yet"}
        to="/app/attendance/attendance-log"
      />
      <StatCard
        loading={loading}
        icon={CalendarDays}
        tone="info"
        label="On leave today"
        value={formatNumber(data?.on_leave_today ?? 0)}
        footnote="Approved leave, incl. half days"
        to="/app/leave/register"
      />
      <StatCard
        loading={loading}
        icon={Hourglass}
        tone="warning"
        label="Pending approvals"
        value={formatNumber(pending?.total ?? 0)}
        footnote={pending ? `${pending.leave} leave · ${pending.permission} permission` : null}
        to="/app/leave/requests"
      />
      <StatCard
        loading={loading}
        icon={Wallet}
        tone="primary"
        label="Last payroll net"
        value={payroll ? formatCurrency(payroll.net, { compact: true }) : "-"}
        trend={trend !== null ? { value: trend, label: "vs prev." } : undefined}
        footnote={payroll ? `${payroll.label} · ${formatNumber(payroll.employees_paid)} paid` : "No payroll run yet"}
        to="/app/payroll/run-payroll"
      />
      <StatCard
        loading={loading}
        icon={Timer}
        tone="danger"
        label="Late today"
        value={formatNumber(att?.late ?? 0)}
        footnote={att ? `Arrived after ${att.late_after}${attendanceDay}` : null}
        to="/app/attendance/attendance-log"
      />
    </div>
  );
};

export default DashboardStats;
