import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { CalendarRange, ClipboardList, Smartphone } from "lucide-react";
import { Page } from "../../../ui/PageHeader";
import Tabs from "../../../ui/Tabs";
import AttendanceLogContent from "./AttendanceLogContent";
import MonthlySummaryContent from "./MonthlySummaryContent";
import MobilePunchesContent from "./MobilePunchesContent";

const TABS = [
  { to: "/app/attendance/attendance-log", label: "Attendance Log", icon: ClipboardList },
  { to: "/app/attendance/monthly-summary", label: "Monthly Summary", icon: CalendarRange },
  { to: "/app/attendance/mobile-punches", label: "Mobile punches", icon: Smartphone },
];

const AttendancePage = () => (
  <Page>
    <Tabs items={TABS} ariaLabel="Attendance sections" />
    <Routes>
      <Route index element={<Navigate to="attendance-log" replace />} />
      <Route path="attendance-log" element={<AttendanceLogContent />} />
      <Route path="monthly-summary" element={<MonthlySummaryContent />} />
      <Route path="mobile-punches" element={<MobilePunchesContent />} />
      <Route path="shift-schedule" element={<Navigate to="/app/settings/attendance" replace />} />
      <Route path="settings" element={<Navigate to="/app/settings/attendance" replace />} />
      <Route path="*" element={<Navigate to="attendance-log" replace />} />
    </Routes>
  </Page>
);

export default AttendancePage;
