import React from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import styles from "./Alert.module.css";
import { cx, renderIcon } from "./utils";

const ICONS = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, info: Info, primary: Info, neutral: Info };

/**
 * Inline banner for page-level messages, warnings and errors.
 * tone: info | success | warning | danger | primary | neutral (default info)
 * title; children: message; icon: overrides the tone icon (false hides it)
 * action: node at the right (e.g. <Button size="sm">Retry</Button>); onClose: shows a dismiss button
 */
const Alert = ({ tone = "info", title, icon, action, onClose, className, children, role }) => (
  <div
    className={cx(styles.alert, styles[tone], className)}
    role={role || (tone === "danger" || tone === "warning" ? "alert" : "status")}
  >
    {icon !== false && renderIcon(icon || ICONS[tone] || Info, { className: styles.icon })}
    <div className={styles.body}>
      {title && <p className={styles.title}>{title}</p>}
      {children && <div className={styles.content}>{children}</div>}
    </div>
    {action && <div className={styles.action}>{action}</div>}
    {onClose && (
      <button type="button" className={styles.close} onClick={onClose} aria-label="Dismiss">
        <X className={styles.closeIcon} aria-hidden="true" />
      </button>
    )}
  </div>
);

export default Alert;
