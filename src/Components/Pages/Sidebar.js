import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import styles from "./Sidebar.module.css";
import StaunchLogo from "../../Images/StaunchLogo.png";
import IconButton from "../../ui/IconButton";
import { cx } from "../../ui/utils";
import { NAV_SECTIONS, isItemActive } from "./navConfig";
import { filterSections, useSite } from "../../services/siteService";

/**
 * App sidebar shared by the HR app and the employee portal.
 * sections: [{ id, title, items: [{ path, label, icon, match?, exact? }] }]
 * collapsed / onToggleCollapsed: icon rail on desktop;
 * mobileOpen / onCloseMobile: off-canvas drawer below 1024px.
 * moduleFilter: hide menus of modules the company has off (not in the provider console).
 */
const Sidebar = ({
  sections = NAV_SECTIONS,
  homePath = "/app/dashboard",
  subtitle = "HR & Payroll",
  collapsed = false,
  onToggleCollapsed,
  mobileOpen = false,
  onCloseMobile,
  moduleFilter = true,
}) => {
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const site = useSite(moduleFilter);
  const visibleSections = filterSections(sections, site);

  // Keep the active item visible in a long (or collapsed) menu.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "nearest" });
  }, [pathname, collapsed]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && onCloseMobile?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <aside
        className={cx(styles.sidebar, collapsed && styles.collapsed, mobileOpen && styles.mobileOpen)}
        aria-label="Main navigation"
      >
        <div className={styles.brand}>
          <Link to={homePath} className={styles.brandLink} title="Staunch HRMS">
            <img src={StaunchLogo} alt="" className={styles.logo} />
            <span className={styles.brandText}>
              <span className={styles.brandName}>Staunch HRMS</span>
              <span className={styles.brandSub}>{subtitle}</span>
            </span>
          </Link>
          <IconButton icon={X} label="Close menu" size="sm" className={styles.closeMobile} onClick={onCloseMobile} />
        </div>

        <nav className={styles.nav} ref={navRef}>
          {visibleSections.map((section) => (
            <div key={section.id} className={styles.section}>
              {section.title && <div className={styles.sectionTitle}>{section.title}</div>}
              <ul className={styles.list}>
                {section.items.map((item) => {
                  const active = isItemActive(item, pathname);
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={cx(styles.link, active && styles.active)}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        onClick={onCloseMobile}
                      >
                        {Icon && <Icon className={styles.icon} aria-hidden="true" strokeWidth={1.9} />}
                        <span className={styles.label}>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {onToggleCollapsed && (
          <div className={styles.footer}>
            <button
              type="button"
              className={styles.collapseButton}
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : undefined}
            >
              {collapsed ? (
                <PanelLeftOpen className={styles.icon} aria-hidden="true" />
              ) : (
                <PanelLeftClose className={styles.icon} aria-hidden="true" />
              )}
              <span className={styles.collapseLabel}>Collapse</span>
            </button>
          </div>
        )}
      </aside>
      {mobileOpen && <div className={styles.backdrop} onClick={onCloseMobile} aria-hidden="true" />}
    </>
  );
};

export default Sidebar;
