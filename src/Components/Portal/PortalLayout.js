import React, { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight, Briefcase, CalendarCheck, CalendarPlus, CalendarRange, Clock, DoorOpen, FileText, Fingerprint, House,
  KeyRound, Landmark, ListChecks, MapPinCheck, Menu, Scale, UserCheck, UserMinus, UserRound,
} from "lucide-react";
import layout from "../Pages/MainLayout.module.css";
import top from "../Pages/TopSection.module.css";
import { filterItems, isModuleOff, useSite } from "../../services/siteService";
import styles from "./PortalLayout.module.css";
import Sidebar from "../Pages/Sidebar";
import { DateChip, TopTitle } from "../Pages/TopSection";
import { useShellState } from "../Pages/MainLayout";
import { isPathActive } from "../Pages/navConfig";
import Button from "../../ui/Button";
import { fetchCurrentUser, getStoredUser, isHr, logout } from "../../services/authService";
import NotificationBell from "../Shared/NotificationBell";
import ProfileMenu from "../Shared/ProfileMenu";
import { isNativeApp } from "../../services/mobileAttendance/native";
import { useRecruitmentRoles } from "../../services/recruitmentAccess";
import { appointmentLetterApi } from "../../services/appointmentLetterApi";

const PORTAL_SECTIONS = [
  { id: "profile", title: "My Profile", icon: UserRound, items: [
    { path: "/portal/profile", label: "My Profile", icon: UserRound },
  ] },
  { id: "time", title: "Attendance", icon: CalendarCheck, items: [
    { path: "/portal/mark-attendance", label: "Mark Attendance", icon: MapPinCheck, appOnly: true },
    { path: "/portal/attendance", label: "My Attendance", icon: CalendarCheck },
    { path: "/portal/missed-punch", label: "Missed Punch", icon: Fingerprint },
  ] },
  { id: "leave", title: "Leave & requests", icon: CalendarPlus, items: [
    { path: "/portal/apply-leave", label: "Apply Leave", icon: CalendarPlus },
    { path: "/portal/apply-permission", label: "Apply Permission", icon: Clock },
    { path: "/portal/apply-wfh", label: "Apply WFH", icon: House },
    { path: "/portal/requests", label: "My Requests", icon: ListChecks },
    { path: "/portal/leave-balance", label: "Leave Balance", icon: Scale },
  ] },
  { id: "pay", title: "Pay & bank", icon: Landmark, items: [
    { path: "/portal/payslips", label: "My Payslips", icon: FileText },
    { path: "/portal/bank-change", label: "Bank Account Change", icon: Landmark },
    { path: "/portal/bank-change-requests", label: "My Bank Change Requests", icon: ListChecks },
  ] },
  { id: "letter", title: "My Appointment Letter", icon: FileText, items: [
    { path: "/portal/appointment-letters", label: "My Appointment Letter", icon: FileText },
  ] },
  { id: "recruitment", title: "Recruitment", icon: Briefcase, items: [
    { path: "/portal/hiring-requests", label: "Hiring Requests", icon: Briefcase },
    { path: "/portal/interviews", label: "My Interviews", icon: Briefcase },
  ] },
  { id: "team", title: "My team", icon: UserCheck, items: [
    { path: "/portal/team-approvals", label: "Team Approvals", icon: UserCheck, managersOnly: true },
    { path: "/portal/team-calendar", label: "Team Calendar", icon: CalendarRange, managersOnly: true },
    { path: "/portal/team-resignations", label: "Resignation Approvals", icon: UserMinus, directReportsOnly: true },
  ] },
  { id: "exit", title: "Resignation", icon: DoorOpen, items: [
    { path: "/portal/resignation", label: "Resignation", icon: DoorOpen },
  ] },
  { id: "account", title: "Change password", icon: KeyRound, utility: true, items: [
    { path: "/portal/change-password", label: "Change Password", icon: KeyRound },
  ] },
];

const PortalLayout = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const shell = useShellState();
  const [user, setUser] = useState(getStoredUser);
  const [appointmentPending, setAppointmentPending] = useState(false);
  const site = useSite();
  const payrollOff = isModuleOff("payroll", site);

  // Refresh once per visit so has_reports (Team Approvals) stays current.
  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => {});
  }, []);
  // An approver who manages nobody still needs Team Approvals while a letter waits for them.
  useEffect(() => {
    if (payrollOff) return;
    appointmentLetterApi.pending()
      .then((rows) => setAppointmentPending(rows.length > 0))
      .catch(() => setAppointmentPending(false));
  }, [payrollOff]);

  const recruitmentMember = useRecruitmentRoles().length > 0;
  const sections = useMemo(
    () =>
      PORTAL_SECTIONS.filter((section) => section.id !== "recruitment" || recruitmentMember).map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            (!item.managersOnly || user?.has_reports ||
              (item.path === "/portal/team-approvals" && appointmentPending)) &&
            (!item.directReportsOnly || user?.has_direct_reports) &&
            (!item.appOnly || isNativeApp())
        ),
      })).filter((section) => section.items.length > 0),
    [user?.has_reports, user?.has_direct_reports, recruitmentMember, appointmentPending]
  );
  // Phones: a bottom tab bar for the most used pages; "Menu" opens the drawer.
  const tabs = filterItems([
    isNativeApp()
      ? { path: "/portal/mark-attendance", label: "Punch", icon: MapPinCheck }
      : { path: "/portal/profile", label: "Profile", icon: UserRound },
    { path: "/portal/attendance", label: "Attendance", icon: CalendarCheck },
    { path: "/portal/apply-leave", label: "Leave", icon: CalendarPlus },
    { path: "/portal/requests", label: "Requests", icon: ListChecks },
  ], site);

  const current = PORTAL_SECTIONS.flatMap((s) => s.items).find((item) => isPathActive(pathname, item.path));
  const title = current?.label || "Employee Portal";

  useEffect(() => {
    document.title = `${title} · Staunch HRMS`;
  }, [title]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const profileLinks = [{ to: "/portal/change-password", label: "Change password", icon: "lock" }];
  if (isHr(user)) profileLinks.push({ to: "/app/dashboard", label: "Back to HR", icon: "swap" });

  return (
    <div className={layout.layoutContainer}>
      <Sidebar
        sections={sections}
        homePath={isNativeApp() ? "/portal/mark-attendance" : "/portal/profile"}
        subtitle="Employee Self-Service"
        collapsed={shell.collapsed}
        onToggleCollapsed={shell.toggleCollapsed}
        mobileOpen={shell.mobileOpen}
        onCloseMobile={shell.closeMobile}
      />
      <div className={layout.contentWrapper}>
        <header className={top.topSection}>
          <TopTitle title={title} section="Employee Portal" onOpenMenu={shell.openMobile} />
          <div className={top.right}>
            <DateChip />
            {isHr(user) && (
              <Button to="/app/dashboard" aria-label="Back to HR" variant="secondary" iconLeft={ArrowLeftRight} className={styles.hrLink}>
                <span className={styles.hrLabel}>Back to HR</span>
              </Button>
            )}
            <span className={top.divider} aria-hidden="true" />
            <NotificationBell />
            <ProfileMenu user={user} links={profileLinks} onLogout={handleLogout} />
          </div>
        </header>
        <main className={layout.mainContent} id="main-content">
          <div className={layout.mainInner}>
            <Outlet context={{ user }} />
          </div>
        </main>
        <nav className={styles.bottomBar} aria-label="Quick links">
          {tabs.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabActive : ""}`}>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <button type="button" className={styles.tab} onClick={shell.openMobile}>
            <Menu size={20} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default PortalLayout;
