import React, { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopSection from "./TopSection";
import styles from "./MainLayout.module.css";

const COLLAPSED_KEY = "staunch_sidebar_collapsed";

// Sidebar rail preference survives reloads; the mobile drawer closes on navigation.
export const useShellState = () => {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch (e) {
      return false;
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

  return { collapsed, toggleCollapsed, mobileOpen, openMobile, closeMobile };
};

const MainLayout = () => {
  const shell = useShellState();
  return (
    <div className={styles.layoutContainer}>
      <Sidebar
        collapsed={shell.collapsed}
        onToggleCollapsed={shell.toggleCollapsed}
        mobileOpen={shell.mobileOpen}
        onCloseMobile={shell.closeMobile}
      />
      <div className={styles.contentWrapper}>
        <TopSection onOpenMenu={shell.openMobile} />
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
