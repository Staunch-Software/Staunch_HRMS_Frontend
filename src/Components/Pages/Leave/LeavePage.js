import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CalendarDays, CalendarRange, Clock, Fingerprint, House, ListChecks, Scale } from "lucide-react";
import { Page } from "../../../ui/PageHeader";
import Tabs from "../../../ui/Tabs";
import LeaveRequestsContent from "./LeaveRequestsContent";
import PermissionRequestsContent from "./PermissionRequestsContent";
import WfhRequestsContent from "./WfhRequestsContent";
import MissedPunchRequestsContent from "./MissedPunchRequestsContent";
import LeaveRegisterContent from "./LeaveRegisterContent";
import LeaveBalancesContent from "./LeaveBalancesContent";
import TeamCalendarContent from "./TeamCalendarContent";
import Redirect from "../../Shared/Redirect";
import { leaveApiService } from "../../../services/leaveApiService";

// countKey: field of GET /leave/pending-counts shown as the tab badge.
const TABS = [
  { to: "/app/leave/requests", label: "Requests", icon: CalendarDays, countKey: "leave" },
  { to: "/app/leave/permissions", label: "Permissions", icon: Clock, countKey: "permissions" },
  { to: "/app/leave/wfh", label: "WFH Requests", icon: House, countKey: "wfh" },
  { to: "/app/leave/missed-punches", label: "Missed Punches", icon: Fingerprint, countKey: "regularizations" },
  { to: "/app/leave/register", label: "Leave Register", icon: ListChecks },
  { to: "/app/leave/balances", label: "Balances", icon: Scale },
  { to: "/app/leave/calendar", label: "Calendar", icon: CalendarRange },
];

const COUNT_REFRESH_MS = 60000;

const usePendingCounts = () => {
  const { pathname } = useLocation();
  const [counts, setCounts] = useState({});
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      leaveApiService.hr
        .pendingCounts()
        .then((data) => !cancelled && setCounts(data || {}))
        .catch(() => {});
    load();
    const timer = setInterval(load, COUNT_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);
  return counts;
};

const LeavePage = () => {
  const counts = usePendingCounts();
  const tabs = useMemo(
    () => TABS.map(({ countKey, ...tab }) => (countKey && counts[countKey] ? { ...tab, count: counts[countKey] } : tab)),
    [counts]
  );
  return (
    <Page>
      <Tabs items={tabs} ariaLabel="Leave sections" />
      <Routes>
        <Route index element={<Navigate to="requests" replace />} />
        <Route path="requests" element={<LeaveRequestsContent />} />
        <Route path="permissions" element={<PermissionRequestsContent />} />
        <Route path="wfh" element={<WfhRequestsContent />} />
        <Route path="missed-punches" element={<MissedPunchRequestsContent />} />
        <Route path="register" element={<LeaveRegisterContent />} />
        <Route path="balances" element={<LeaveBalancesContent />} />
        <Route path="calendar" element={<TeamCalendarContent />} />
        <Route path="leave-types" element={<Redirect to="/app/settings/leave/leave-types" />} />
        <Route path="leave-types/add" element={<Redirect to="/app/settings/leave/leave-types/add" />} />
        <Route path="leave-types/:id/edit" element={<Redirect to="/app/settings/leave/leave-types/:id/edit" />} />
        <Route path="leave-log" element={<Navigate to="/app/leave/requests" replace />} />
        <Route path="settings" element={<Navigate to="/app/settings/attendance" replace />} />
        <Route path="*" element={<Navigate to="/app/leave/requests" replace />} />
      </Routes>
    </Page>
  );
};

export default LeavePage;
