import React from "react";
import { Inbox } from "lucide-react";
import styles from "./EmptyState.module.css";
import { cx, renderIcon } from "./utils";

/**
 * "Nothing here yet" block for empty lists, tables and charts.
 * icon: lucide icon (default Inbox); title; text; action: node (usually a Button); compact: less padding
 */
const EmptyState = ({ icon = Inbox, title = "Nothing to show", text, action, compact = false, className }) => (
  <div className={cx(styles.empty, compact && styles.compact, className)}>
    <span className={styles.iconWrap}>{renderIcon(icon, { className: styles.icon })}</span>
    {title && <p className={styles.title}>{title}</p>}
    {text && <p className={styles.text}>{text}</p>}
    {action && <div className={styles.action}>{action}</div>}
  </div>
);

export default EmptyState;
