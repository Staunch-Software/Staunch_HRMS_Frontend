import React, { useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styles from "./Tabs.module.css";
import { cx, renderIcon } from "./utils";

function RoutePicker({ items, ariaLabel }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = items.findIndex(item => pathname === item.to || (!item.end && pathname.startsWith(item.to + "/")));
  return <Picker items={items} active={active} label={ariaLabel} choose={item => navigate(item.to)} />;
}

function Picker({ items, active, label, choose }) {
  return <select aria-label={label} className={styles.compactNav} value={active}
    onChange={event => choose(items[Number(event.target.value)])}>
    {active < 0 && <option disabled value={-1}>Choose section</option>}
    {items.map((item, index) => <option key={item.value ?? item.to} disabled={item.disabled} value={index}>
      {item.label}{item.count != null ? " (" + item.count + ")" : ""}
    </option>)}
  </select>;
}

/**
 * Underline tabs.
 * items: [{ value, label, icon?, count?, to?, end?, disabled? }]
 *   - with `to` the tab is a NavLink (route-driven tabs; active comes from the URL)
 *   - otherwise pass `value` + `onChange(value)` (state-driven tabs)
 * Arrow keys move between state-driven tabs.
 */
const Tabs = ({ items = [], value, onChange, className, ariaLabel = "Tabs" }) => {
  const listRef = useRef(null);

  const onKeyDown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const buttons = Array.from(listRef.current?.querySelectorAll("[role='tab']:not(:disabled)") || []);
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    e.preventDefault();
    const next = buttons[(index + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
    next.focus();
    next.click();
  };

  const inner = (item) => (
    <>
      {renderIcon(item.icon, { className: styles.tabIcon })}
      <span>{item.label}</span>
      {item.count !== undefined && item.count !== null && <span className={styles.count}>{item.count}</span>}
    </>
  );

  const routed = items.some((item) => item.to);
  const compact = items.length > 3 && items.every(item => typeof item.label === "string" && (routed ? item.to?.startsWith?.("/") && !item.to.includes("?") : true));
  return (<>
    {compact && (routed ? <RoutePicker items={items} ariaLabel={ariaLabel} /> :
      <Picker items={items} active={items.findIndex(item => item.value === value)} label={ariaLabel} choose={item => onChange?.(item.value)} />)}
    <div
      ref={listRef}
      className={cx(styles.tabs, className)}
      role={routed ? undefined : "tablist"}
      aria-label={ariaLabel}
      onKeyDown={routed ? undefined : onKeyDown}
    >
      {items.map((item) =>
        item.to ? (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cx(styles.tab, isActive && styles.active)}
          >
            {inner(item)}
          </NavLink>
        ) : (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={value === item.value}
            tabIndex={value === item.value ? 0 : -1}
            disabled={item.disabled}
            className={cx(styles.tab, value === item.value && styles.active)}
            onClick={() => onChange?.(item.value)}
          >
            {inner(item)}
          </button>
        )
      )}
    </div>
  </>);
};

export default Tabs;
