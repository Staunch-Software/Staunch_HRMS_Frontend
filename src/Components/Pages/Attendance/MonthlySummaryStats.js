import React, { useMemo } from "react";
import { CalendarX, Clock, Fingerprint, Timer, TrendingDown, Users } from "lucide-react";
import StatCard from "../../../ui/StatCard";
import styles from "./MonthlySummaryContent.module.css";
import { formatNumber } from "../../../ui/format";
import { fmtDays } from "./attendanceCalendarUtils";
import { groupTotals } from "./monthlySummaryUtils";

// KPI tiles for the selected pay group and month.
const MonthlySummaryStats = ({ data, results, loading }) => {
  const g = useMemo(() => groupTotals(results), [results]);
  const show = loading || Boolean(data);
  if (!show) return null;

  return (
    <div className={styles.stats}>
      <StatCard
        loading={loading}
        icon={Users}
        tone="primary"
        label="Employees"
        value={formatNumber(data?.employeesInScope ?? 0)}
        footnote={`${results.length} processed · ${g.sent} sent${g.changed ? ` (${g.changed} changed)` : ""}`}
      />
      <StatCard
        loading={loading}
        icon={TrendingDown}
        tone="danger"
        label="Total LOP"
        value={fmtDays(g.totalLop)}
        footnote={`days · ${g.lopPeople} employee(s) with LOP`}
      />
      <StatCard
        loading={loading}
        icon={Timer}
        tone="warning"
        label="Lates"
        value={formatNumber(g.lates)}
        footnote={`Late LOP ${fmtDays(g.lateLop)} day(s)`}
      />
      <StatCard
        loading={loading}
        icon={CalendarX}
        tone="danger"
        label="Absent"
        value={fmtDays(g.absent)}
        footnote="LOP days for absence"
      />
      <StatCard
        loading={loading}
        icon={Clock}
        tone="info"
        label="Permission LOP"
        value={fmtDays(g.permissionLop)}
        footnote={`${g.permissionPeople} employee(s)`}
      />
      <StatCard
        loading={loading}
        icon={Fingerprint}
        tone="neutral"
        label="Missing punches"
        value={formatNumber(data?.missingPunchDays ?? 0)}
        footnote="Days with a missing IN or OUT"
      />
    </div>
  );
};

export default MonthlySummaryStats;
