// Portal home: greeting, leave balances, recent requests, quick actions and the profile.
import React, { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import styles from "./Portal.module.css";
import { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Button from "../../ui/Button";
import Alert from "../../ui/Alert";
import KeyValue from "../../ui/KeyValue";
import Skeleton from "../../ui/Skeleton";
import EmptyState from "../../ui/EmptyState";
import BalanceCards from "./PortalBalanceCards";
import RecentRequestsCard, { recentRequests } from "./RecentRequestsCard";
import { QuickActions, WelcomeHero } from "./PortalWelcome";
import { getMyProfile } from "../../services/authService";
import { leaveApiService } from "../../services/leaveApiService";
import { wfhApiService } from "../../services/wfhApiService";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2024-04-01" -> "01 Apr 2024" without timezone shifts.
export const formatIsoDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return y && m && d ? `${d} ${MONTHS[parseInt(m, 10) - 1]} ${y}` : String(iso);
};

const notSet = (value) => value || <span className={styles.muted}>Not set</span>;

const MyProfilePage = () => {
  const { user } = useOutletContext() || {};
  const year = new Date().getFullYear();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [balances, setBalances] = useState(null);
  const [recent, setRecent] = useState(null);

  useEffect(() => {
    getMyProfile()
      .then(setProfile)
      .catch((err) => setError(err.message || "Could not load your profile."));
    leaveApiService.me
      .balances(year)
      .then((data) => setBalances(data?.balances || []))
      .catch(() => setBalances([]));
    Promise.all([leaveApiService.me.leaveApplications(), leaveApiService.me.permissions(), wfhApiService.me.list()])
      .then(([leaves, permissions, wfh]) => setRecent(recentRequests(leaves || [], permissions || [], wfh || [])))
      .catch(() => setRecent([]));
  }, [year]);

  const manager = profile?.reporting_manager_name
    ? `${profile.reporting_manager_name}${profile.reporting_manager_code ? ` (${profile.reporting_manager_code})` : ""}`
    : "";
  const name = profile?.name || user?.employee_name || user?.username || "";
  const role = [profile?.designation, profile?.department].filter(Boolean).join(", ");

  return (
    <Page>
      <WelcomeHero name={name} subtitle={role} />
      {error && <Alert tone="danger" title="Could not load your profile">{error}</Alert>}

      <Card
        title={`Leave balance ${year}`}
        subtitle="Available = balance minus requests still awaiting approval"
        actions={<Button variant="link" size="sm" to="/portal/leave-balance">View details</Button>}
      >
        {balances !== null && balances.length === 0 ? (
          <EmptyState compact title={`No leave balances for ${year}`} text="HR has not credited leave for this year yet." />
        ) : (
          <BalanceCards balances={balances || []} loading={balances === null} />
        )}
      </Card>

      <div className={styles.row}>
        <RecentRequestsCard items={recent || []} loading={recent === null} />
        <QuickActions />
      </div>

      <Card title="My profile" subtitle="To correct any of these details, contact HR.">
        {!profile && !error && <Skeleton lines={4} />}
        {profile && (
          <KeyValue
            columns={3}
            className={styles.profileGrid}
            items={[
              { label: "Name", value: notSet(profile.name) },
              { label: "Employee ID", value: notSet(profile.employee_code) },
              { label: "Department", value: notSet(profile.department) },
              { label: "Designation", value: notSet(profile.designation) },
              { label: "Work Location", value: notSet(profile.work_location) },
              { label: "Date of Joining", value: notSet(formatIsoDate(profile.date_of_joining)) },
              { label: "Reporting Manager", value: notSet(manager) },
              { label: "Work Email", value: notSet(profile.work_email) },
              { label: "Personal Email", value: notSet(profile.personal_email) },
              { label: "Mobile", value: notSet(profile.mobile_number) },
            ]}
          />
        )}
      </Card>
    </Page>
  );
};

export default MyProfilePage;
