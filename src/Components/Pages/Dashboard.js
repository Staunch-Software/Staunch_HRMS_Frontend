import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, RefreshCw, Sun, Moon } from "lucide-react";
import styles from "./Dashboard.module.css";
import { Page } from "../../ui/PageHeader";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import IconButton from "../../ui/IconButton";
import { formatDate } from "../../ui/format";
import { isModuleOff, useSite } from "../../services/siteService";
import { getStoredUser } from "../../services/authService";
import { getDashboardOverview } from "../../services/dashboardApiService";
import { toSyncStatus } from "../../services/attendanceApiService";
import SyncStaleAlert from "./Attendance/SyncStaleAlert";
import DashboardStats from "./Dashboard/DashboardStats";
import PayrollTrendCard from "./Dashboard/PayrollTrendCard";
import AttendanceTrendCard from "./Dashboard/AttendanceTrendCard";
import HeadcountCard from "./Dashboard/HeadcountCard";
import RecentRunsCard from "./Dashboard/RecentRunsCard";
import PendingApprovalsCard from "./Dashboard/PendingApprovalsCard";
import QuickActions from "./Dashboard/QuickActions";
import DataCheckCard from "./Dashboard/DataCheckCard";

const greetingFor = (hour) => (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");

const firstName = (user) => {
  const name = user?.employee_name || user?.username || "";
  return name.split(/\s+/)[0] || "there";
};

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const user = getStoredUser();
  const now = new Date();
  const DayIcon = now.getHours() < 18 && now.getHours() >= 6 ? Sun : Moon;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getDashboardOverview());
    } catch (err) {
      setError(err.message || "Could not load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const site = useSite();
  const attendance = !isModuleOff("attendance", site);
  const payroll = !isModuleOff("payroll", site);
  const leave = !isModuleOff("leave", site);
  const att = attendance && data?.attendance_today;

  return (
    <Page>
      <div className={styles.greeting}>
        <div className={styles.welcome}>
          <span className={styles.dayIcon}><DayIcon aria-hidden="true" size={24} /></span>
          <h2 className={styles.hello}>
            {greetingFor(now.getHours())}, {firstName(user)}
          </h2>
        </div>
        <div className={styles.greetingRight}>
          <span className={styles.dateChip}>
            <CalendarDays aria-hidden="true" />
            {formatDate(now, "long")}
          </span>
          <IconButton icon={RefreshCw} label="Refresh dashboard" variant="secondary" onClick={load} disabled={loading} />
        </div>
      </div>

      {error && (
        <Alert
          tone="danger"
          title="The dashboard could not be loaded"
          action={<Button size="sm" onClick={load}>Try again</Button>}
        >
          {error}
        </Alert>
      )}
      <DashboardStats data={data} loading={loading} site={site} />
      <div className={styles.notices}>
        <div className={styles.attendanceNotes}>
          {!loading && attendance && <SyncStaleAlert status={toSyncStatus(data?.attendance_sync)} onSynced={load} />}
          {!loading && att?.has_data && !att.is_today && (
            <Alert tone="info">
              Today’s attendance is pending. Showing {formatDate(att.date, "long")}.
            </Alert>
          )}
        </div>
        <DataCheckCard />
      </div>

      <div className={styles.row}>
        {payroll && <PayrollTrendCard trend={data?.payroll_trend} summary={data?.payroll_summary} loading={loading} />}
        <HeadcountCard headcount={data?.headcount} loading={loading} />
        {attendance && <AttendanceTrendCard trend={data?.attendance_trend} loading={loading} />}
        <QuickActions site={site} />
        {payroll && <RecentRunsCard runs={data?.recent_runs} loading={loading} />}
        {leave && <PendingApprovalsCard pending={data?.pending_approvals} loading={loading} />}
      </div>
    </Page>
  );
};

export default Dashboard;
