import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopSection from "./TopSection";
import SupportBanner from "../Support/SupportBanner";
import styles from "./MainLayout.module.css";
import { NAV_SECTIONS } from "./navConfig";
import { useRecruitmentRoles } from "../../services/recruitmentAccess";

const COLLAPSED_KEY = "staunch_sidebar_collapsed";

// Sidebar rail preference survives reloads; the mobile drawer closes on navigation.
export const useShellState = () => {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(COLLAPSED_KEY) !== "0";
    } catch (e) {
      return true;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1");
      } catch (e) {
        // Preference just won't persist.
      }
      return !value;
    });
  }, []);
  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const resized = () => { if (window.innerWidth >= 1024) closeMobile(); };
    window.addEventListener("resize", resized);
    return () => window.removeEventListener("resize", resized);
  }, [mobileOpen, closeMobile]);

  return { collapsed, toggleCollapsed, mobileOpen, openMobile, closeMobile };
};

const MainLayout = () => {
  const shell = useShellState();
  const recruiter = useRecruitmentRoles().includes("HR");
  const sections = useMemo(
    () => (recruiter ? NAV_SECTIONS : NAV_SECTIONS.filter((section) => section.id !== "recruitment")),
    [recruiter]
  );
  return (
    <div className={styles.layoutContainer}>
      <Sidebar
        sections={sections}
        collapsed={shell.collapsed}
        onToggleCollapsed={shell.toggleCollapsed}
        mobileOpen={shell.mobileOpen}
        onCloseMobile={shell.closeMobile}
      />
      <div className={styles.contentWrapper}>
        <SupportBanner />
        <TopSection onOpenMenu={shell.openMobile} recruiter={recruiter} />
        <main className={styles.mainContent} id="main-content">
          <div className={styles.mainInner}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
