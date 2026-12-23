// Provider console for Staunch staff, served under /console on the console
// host (e.g. admin.hr.staunchtec.com). Loaded on demand, so customers never
// download it. Its own sign-in, separate from every customer's logins.
import React from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, Building2, History, LifeBuoy, LogOut, Menu, Rocket, UserCog } from "lucide-react";
import { Button, IconButton } from "../ui";
import Sidebar from "../Components/Pages/Sidebar";
import { useShellState } from "../Components/Pages/MainLayout";
import layout from "../Components/Pages/MainLayout.module.css";
import { getConsoleUser, hasConsoleToken, ROLE_OWNER, signOut } from "./consoleApi";
import ConsoleLogin from "./pages/ConsoleLogin";
import ConsoleChangePassword from "./pages/ConsoleChangePassword";
import CustomersPage from "./pages/CustomersPage";
import CustomerDetailPage from "./pages/CustomerDetailPage";
import HealthPage from "./pages/HealthPage";
import SupportPage from "./pages/SupportPage";
import ReleasesPage from "./pages/ReleasesPage";
import ActivityPage from "./pages/ActivityPage";
import StaffPage from "./pages/StaffPage";
import styles from "./Console.module.css";

const sectionsFor = (user) => [
  {
    id: "console",
    title: "Provider console",
    items: [
      { path: "/console/customers", label: "Customers", icon: Building2 },
      { path: "/console/health", label: "Health", icon: Activity },
      { path: "/console/support", label: "Support access", icon: LifeBuoy },
      { path: "/console/releases", label: "Releases", icon: Rocket },
      { path: "/console/activity", label: "Activity", icon: History },
      ...(user?.role === ROLE_OWNER ? [{ path: "/console/staff", label: "Staff logins", icon: UserCog }] : []),
    ],
  },
];

const RequireConsole = ({ allowPasswordChange = false, children }) => {
  const location = useLocation();
  if (!hasConsoleToken()) return <Navigate to="/console/login" replace state={{ from: location.pathname }} />;
  const user = getConsoleUser();
  if (user?.must_change_password && !allowPasswordChange) return <Navigate to="/console/change-password" replace />;
  return children;
};

const ConsoleLayout = () => {
  const shell = useShellState();
  const navigate = useNavigate();
  const user = getConsoleUser();
  const sections = sectionsFor(user);
  const leave = () => {
    signOut();
    navigate("/console/login");
  };
  return (
    <div className={layout.layoutContainer}>
      <Sidebar
        sections={sections}
        homePath="/console/customers"
        subtitle="Provider console"
        moduleFilter={false}
        collapsed={shell.collapsed}
        onToggleCollapsed={shell.toggleCollapsed}
        mobileOpen={shell.mobileOpen}
        onCloseMobile={shell.closeMobile}
      />
      <div className={layout.contentWrapper}>
        <header className={styles.header}>
          <IconButton icon={Menu} label="Open menu" className={styles.menuButton} onClick={shell.openMobile} />
          <h1 className={styles.pageName}>Provider console</h1>
          <span className={styles.spacer} />
          <span className={styles.who}>
            <strong>{user?.display_name}</strong>
            <span className={styles.role}>{user?.role}</span>
          </span>
          <Button size="sm" variant="ghost" iconLeft={LogOut} onClick={leave}>Sign out</Button>
        </header>
        <main className={layout.mainContent} id="main-content">
          <div className={layout.mainInner}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

const ConsoleApp = () => (
  <Routes>
    <Route path="login" element={<ConsoleLogin />} />
    <Route path="change-password" element={<RequireConsole allowPasswordChange><ConsoleChangePassword /></RequireConsole>} />
    <Route element={<RequireConsole><ConsoleLayout /></RequireConsole>}>
      <Route index element={<Navigate to="customers" replace />} />
      <Route path="customers" element={<CustomersPage />} />
      <Route path="customers/:slug" element={<CustomerDetailPage />} />
      <Route path="health" element={<HealthPage />} />
      <Route path="support" element={<SupportPage />} />
      <Route path="releases" element={<ReleasesPage />} />
      <Route path="activity" element={<ActivityPage />} />
      <Route path="staff" element={<StaffPage />} />
      <Route path="*" element={<Navigate to="customers" replace />} />
    </Route>
  </Routes>
);

export default ConsoleApp;
