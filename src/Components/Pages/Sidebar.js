import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import styles from "./Sidebar.module.css";
import StaunchLogo from "../../Images/StaunchLogo.png";
import { cx } from "../../ui/utils";
import { NAV_SECTIONS, isItemActive } from "./navConfig";
import { filterSections, useSite } from "../../services/siteService";

const focusable = "a[href],button:not(:disabled),summary";

// Only a module's own pages are shown, in a flyout on desktop and a
// second drawer level on phones. The console already has a short flat list.
export default function Sidebar({
  sections = NAV_SECTIONS, homePath = "/app/dashboard", subtitle = "HR & Payroll",
  collapsed = false, onToggleCollapsed, mobileOpen = false, onCloseMobile, moduleFilter = true,
}) {
  const { pathname, search } = useLocation();
  const site = useSite(moduleFilter);
  const root = useRef(null);
  const panel = useRef(null);
  const trigger = useRef(null);
  const closeButton = useRef(null);
  const [selected, select] = useState(null);
  const visible = filterSections(sections, site);
  const modules = visible.flatMap(section => section.id === "console"
    ? section.items.map(item => ({ ...item, title: item.label, id: item.path, items: [item] }))
    : [section]);
  const current = modules.find(section => section.id === selected?.id && section.items.length > 1);
  const company = pathname.startsWith("/app/recruitment/") && new URLSearchParams(search).get("company");
  const groups = new Map();
  for (const item of current?.items || []) {
    const group = item.category || "";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
  }

  function closePanel() {
    select(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function leave() {
    select(null);
    onCloseMobile?.();
  }

  useEffect(() => { select(null); }, [pathname, mobileOpen, collapsed]);
  useEffect(() => {
    if (!mobileOpen) return;
    const opener = document.activeElement;
    closeButton.current?.focus();
    return () => opener?.focus?.();
  }, [mobileOpen]);

  const panelId = current?.id;
  useEffect(() => {
    if (!panelId) return;
    const target = panel.current;
    const first = target.querySelector('[aria-current="page"]') || target.querySelector("summary, a");
    first?.focus({ preventScroll: true });
    first?.scrollIntoView?.({ block: "nearest" });
    const dismiss = event => {
      if (!root.current?.contains(event.target)) select(null);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [panelId]);
  useEffect(() => {
    if (!mobileOpen && !panelId) return;
    function handleKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (panelId) closePanel();
        else onCloseMobile?.();
        return;
      }
      const container = panel.current || root.current;
      const controls = [...container.querySelectorAll(focusable)].filter(el => el.getClientRects().length);
      const active = document.activeElement;
      if (event.key === "Tab" && controls.length) {
        if (event.shiftKey && active === controls[0]) {
          event.preventDefault();
          controls.at(-1).focus();
        } else if (!event.shiftKey && active === controls.at(-1)) {
          event.preventDefault();
          controls[0].focus();
        }
      }
      if (panelId && ["ArrowDown", "ArrowUp"].includes(event.key) && controls.length) {
        event.preventDefault();
        const index = controls.indexOf(active) + (event.key === "ArrowUp" ? -1 : 1);
        controls[(index + controls.length) % controls.length].focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [mobileOpen, panelId, onCloseMobile]);

  function entry(section) {
    const { id, icon: Icon, items } = section;
    const title = section.title;
    const active = items.some(item => isItemActive(item, pathname));
    const expanded = current?.id === id;
    const props = {
      className: cx(styles.link, active && styles.active, expanded && styles.expanded),
      "aria-label": title,
    };
    const label = <><Icon size={21} strokeWidth={1.8} aria-hidden="true" />
      <span className={styles.label}>{title}</span></>;
    return <li key={id}>
      {items.length === 1 ? (
        <Link {...props} to={items[0].path} onClick={leave} aria-current={active ? "page" : undefined}>{label}</Link>
      ) : (
        <button {...props} type="button" aria-expanded={expanded} aria-controls={expanded ? "module-pages" : undefined}
          onClick={event => {
            trigger.current = event.currentTarget;
            const top = trigger.current.getBoundingClientRect().top;
            select(expanded ? null : { id, top: Math.max(12, Math.min(top - 12, window.innerHeight - (items.length * 41 + 116))) });
          }}>
          {label}<ChevronRight size={15} className={styles.arrow} aria-hidden="true"/>
        </button>
      )}
    </li>;
  }

  return <>
    {mobileOpen && <div className={styles.backdrop} onClick={leave} aria-hidden="true" />}
    <aside ref={root} aria-label="Main navigation" className={cx(styles.sidebar,
      collapsed && styles.collapsed, mobileOpen && styles.mobileOpen, current && styles.drilled)}>
      <div className={styles.brand}>
        <Link to={homePath} onClick={leave} className={styles.brandLink} aria-label="Staunch HRMS">
          <span className={styles.mark}><img src={StaunchLogo} alt="" /></span>
          <span className={styles.brandText}>Staunch <span>HRMS</span></span>
        </Link>
        <button type="button" className={styles.closeMobile} ref={closeButton} aria-label="Close menu" onClick={leave}>
          <X size={20} />
        </button>
      </div>
      <nav className={styles.nav} aria-label={subtitle}>
        <div className={styles.caption}>{subtitle}</div>
        <ul className={styles.list}>{modules.filter(m => !m.utility).map(entry)}</ul>
        {modules.some(m => m.utility) && <ul className={cx(styles.list, styles.tools)}>
          {modules.filter(m => m.utility).map(entry)}
        </ul>}
      </nav>
      {onToggleCollapsed && <div className={styles.footer}>
        <button className={styles.link} type="button" onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : undefined}>
          {collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}
          <span className={styles.label}>Collapse sidebar</span>
        </button>
      </div>}
      {current && <nav ref={panel} id="module-pages" aria-label={current.title + " pages"}
        style={{ "--menu-y": selected.top + "px" }}
        className={cx(styles.flyout, current.id === "settings" && styles.settings)}>
        <div className={styles.panelHead}>
          <button type="button" aria-label="Back to modules" onClick={closePanel}><ArrowLeft size={18}/></button>
          <strong>{current.title}</strong>
          <button type="button" aria-label="Close pages" onClick={mobileOpen ? leave : closePanel}><X size={17}/></button>
        </div>
        <div className={styles.groups}>
          {[...groups].map(([group, items]) => {
            const links = items.map(item => {
              const Icon = item.icon;
              const active = isItemActive(item, pathname);
              const to = company && current.id === "recruitment"
                ? { pathname: item.path, search: "?" + new URLSearchParams({company}) } : item.path;
              return <Link key={item.path} to={to} onClick={leave} className={styles.page}
                aria-current={active ? "page" : undefined}>
                {Icon && !group && <Icon size={17} strokeWidth={1.8} aria-hidden="true" />}
                <span>{item.label}</span>{active && <Check size={16} aria-hidden="true" />}
              </Link>;
            });
            if (mobileOpen && current.id === "settings") {
              return <details key={group} name="settings-group" className={styles.disclosure}
                open={items.some(item => isItemActive(item, pathname))}>
                <summary>{group}<ChevronRight size={16} aria-hidden="true" /></summary>
                {links}
              </details>;
            }
            return <div className={styles.pageGroup} key={group}>
              {group && <div className={styles.groupTitle}>{group}</div>}
              {links}
            </div>;
          })}
        </div>
      </nav>}
    </aside>
  </>;
}
