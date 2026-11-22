import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import styles from "./Toast.module.css";
import { cx } from "./utils";

const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };
const ToastContext = createContext(null);
let nextId = 1;

const ToastItem = ({ toast, onDismiss }) => {
  const [leaving, setLeaving] = useState(false);
  const close = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onDismiss(toast.id), 180);
  }, [onDismiss, toast.id]);

  useEffect(() => {
    if (!toast.duration) return undefined;
    const timer = setTimeout(close, toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration, close]);

  const Icon = ICONS[toast.type] || Info;
  return (
    <div
      className={cx(styles.toast, styles[toast.type], leaving && styles.leaving)}
      role={toast.type === "error" ? "alert" : "status"}
    >
      <Icon className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        {toast.title && <p className={styles.title}>{toast.title}</p>}
        {toast.message && <p className={styles.message}>{toast.message}</p>}
      </div>
      <button type="button" className={styles.close} onClick={close} aria-label="Dismiss notification">
        <X className={styles.closeIcon} aria-hidden="true" />
      </button>
    </div>
  );
};

/** Wrap the app once (done in src/index.js). */
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((input) => {
    const toast = { id: nextId++, type: "info", duration: 4500, ...(typeof input === "string" ? { message: input } : input) };
    setToasts((list) => [...list.slice(-4), toast]);
    return toast.id;
  }, []);

  const api = useMemo(() => {
    const shortcut = (type, duration) => (message, title, options = {}) =>
      show({ type, message, title, ...(duration ? { duration } : null), ...options });
    return {
      show,
      dismiss,
      success: shortcut("success"),
      error: shortcut("error", 7000),
      warning: shortcut("warning", 6000),
      info: shortcut("info"),
    };
  }, [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className={styles.region} aria-live="polite">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};

/**
 * const toast = useToast();
 * toast.success("Employee saved");                 // message
 * toast.error(err.message, "Could not save");      // message, title
 * toast.show({ type: "warning", title, message, duration: 0 }); // duration 0 = stays until closed
 */
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
};
