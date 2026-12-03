import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import styles from "./Dashboard.module.css";
import { Page } from "../../ui/PageHeader";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import IconButton from "../../ui/IconButton";
import { formatDate } from "../../ui/format";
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

  const att = data?.attendance_today;

  return (
    <Page>
      <div className={styles.greeting}>
        <div>
          <h2 className={styles.hello}>
            {greetingFor(now.getHours())}, {firstName(user)}
          </h2>
          <p className={styles.helloSub}>Here is what is happening across your workforce today.</p>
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
      {!loading && <SyncStaleAlert status={toSyncStatus(data?.attendance_sync)} onSynced={load} />}
      {!loading && att?.has_data && !att.is_today && (
        <Alert tone="info">
          No attendance has been recorded for today yet, so today's attendance figures show{" "}
          {formatDate(att.date, "long")}, the latest day with data.
        </Alert>
      )}

      <DataCheckCard />
      <DashboardStats data={data} loading={loading} />

      <div className={styles.row}>
        <PayrollTrendCard trend={data?.payroll_trend} summary={data?.payroll_summary} loading={loading} />
        <HeadcountCard headcount={data?.headcount} loading={loading} />
      </div>

      <div className={styles.row}>
        <AttendanceTrendCard trend={data?.attendance_trend} loading={loading} />
        <QuickActions />
      </div>

      <div className={styles.row}>
        <RecentRunsCard runs={data?.recent_runs} loading={loading} />
        <PendingApprovalsCard pending={data?.pending_approvals} loading={loading} />
      </div>
    </Page>
  );
};

export default Dashboard;
