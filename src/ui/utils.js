import React, { useEffect, useRef } from "react";

// Joins truthy class names: cx("a", cond && "b") -> "a b".
export const cx = (...names) => names.filter(Boolean).join(" ");

export const TONES = ["primary", "success", "warning", "danger", "info", "neutral"];

// Accepts a lucide component (Users), a rendered element (<Users />) or null.
export const renderIcon = (icon, props = {}) => {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  const Icon = icon;
  return <Icon aria-hidden="true" focusable="false" strokeWidth={1.9} {...props} />;
};

// Calls handler on Escape while active.
export const useEscape = (active, handler) => {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return undefined;
    // A control that handled Escape itself (e.g. an open Select menu) wins.
    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) ref.current?.(e);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);
};

// Calls handler on a mousedown outside ref while active.
export const useClickOutside = (ref, active, handler) => {
  const saved = useRef(handler);
  saved.current = handler;
  useEffect(() => {
    if (!active) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) saved.current?.(e);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [ref, active]);
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Locks body scroll, moves focus into the panel, traps Tab inside it and
// restores focus to the previously focused element on close.
export const useDialogFocus = (open, panelRef) => {
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    // The panel itself takes focus unless a child asks for it with data-autofocus.
    const first = panel?.querySelector("[data-autofocus]");
    (first || panel)?.focus?.();

    const onKey = (e) => {
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, panelRef]);
};

// Stable colour index for a string (used by Avatar).
export const hashString = (text = "") => {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
};
