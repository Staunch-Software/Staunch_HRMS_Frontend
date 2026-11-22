import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import styles from "./Dropdown.module.css";
import { cx, renderIcon, useClickOutside, useEscape } from "./utils";

/**
 * Menu or popover anchored to a trigger, portalled so tables/cards never clip it.
 * trigger: element (Button / IconButton / FilterChip) - Dropdown adds onClick + aria-expanded
 * items: [{ label, icon?, onClick?, to?, danger?, disabled? } | { divider: true } | { section: "Label" }]
 * children: custom popover content instead of items (e.g. a filter form); it may be a
 *   function (close) => node so the content can close the panel.
 * align: start | end (default end); width: panel width (px) for custom content.
 */
const Dropdown = ({ trigger, items, children, align = "end", width, className }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const wrapRef = useRef(null);
  const panelRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);

  useEscape(open, close);
  useClickOutside(panelRef, open, (e) => {
    if (wrapRef.current?.contains(e.target)) return;
    // Portalled menus opened from inside the panel (Select) are not "outside".
    if (e.target.closest?.(".ui-select__menu-portal, .ui-select__menu, [data-dropdown-keep]")) return;
    close();
  });

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const r = wrapRef.current?.getBoundingClientRect();
      const panel = panelRef.current;
      if (!r || !panel) return;
      const pw = panel.offsetWidth;
      const ph = panel.offsetHeight;
      let left = align === "start" ? r.left : r.right - pw;
      left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
      const below = r.bottom + 6;
      const top = below + ph > window.innerHeight - 8 && r.top - ph - 6 > 8 ? r.top - ph - 6 : below;
      setPos({ top, left });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  const triggerEl = React.cloneElement(trigger, {
    onClick: (e) => {
      trigger.props.onClick?.(e);
      setOpen((v) => !v);
    },
    "aria-expanded": open,
    "aria-haspopup": items ? "menu" : "dialog",
  });

  const renderItem = (item, i) => {
    if (item.divider) return <div key={`d-${i}`} className={styles.divider} role="separator" />;
    if (item.section) return <div key={`s-${i}`} className={styles.label}>{item.section}</div>;
    const cls = cx(styles.item, item.danger && styles.danger);
    const inner = (
      <>
        {renderIcon(item.icon, { className: styles.itemIcon })}
        <span>{item.label}</span>
      </>
    );
    if (item.to && !item.disabled) {
      return (
        <Link key={item.label} to={item.to} className={cls} role="menuitem" onClick={close}>
          {inner}
        </Link>
      );
    }
    return (
      <button
        key={item.label}
        type="button"
        role="menuitem"
        className={cls}
        disabled={item.disabled}
        onClick={(e) => {
          close();
          item.onClick?.(e);
        }}
      >
        {inner}
      </button>
    );
  };

  return (
    <span ref={wrapRef} className={cx(styles.trigger, className)}>
      {triggerEl}
      {open &&
        createPortal(
          <div
            ref={panelRef}
            className={cx(styles.panel, !items && styles.custom)}
            role={items ? "menu" : "dialog"}
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width }}
          >
            {items ? items.filter(Boolean).map(renderItem) : typeof children === "function" ? children(close) : children}
          </div>,
          document.body
        )}
    </span>
  );
};

export default Dropdown;
