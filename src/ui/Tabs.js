import React, { useRef } from "react";
import { NavLink } from "react-router-dom";
import styles from "./Tabs.module.css";
import { cx, renderIcon } from "./utils";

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
  return (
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
  );
};

export default Tabs;
