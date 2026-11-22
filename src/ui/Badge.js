import React from "react";
import styles from "./Badge.module.css";
import { cx, renderIcon } from "./utils";
import { humanize } from "./format";

/**
 * Small label pill.
 * tone: primary | success | warning | danger | info | neutral (default neutral)
 * variant: soft | solid | outline (default soft); size: sm | md; dot: leading dot; icon: lucide icon
 */
const Badge = ({ tone = "neutral", variant = "soft", size = "md", dot = false, icon, className, children, ...rest }) => (
  <span
    className={cx(styles.badge, styles[tone], variant !== "soft" && styles[variant], size === "sm" && styles.sm, className)}
    {...rest}
  >
    {dot && <span className={styles.dot} aria-hidden="true" />}
    {renderIcon(icon, { className: styles.icon })}
    {children}
  </span>
);

// Status text -> tone. Keys are normalised (lower-case, no spaces/underscores).
const STATUS_TONES = {
  active: "success", approved: "success", paid: "success", present: "success", completed: "success",
  success: "success", verified: "success", sent: "success", included: "success", enabled: "success",
  pending: "warning", pendingapproval: "warning", pendinghr: "warning", pendingmanager: "warning",
  onhold: "warning", late: "warning", halfday: "warning", partial: "warning", review: "warning",
  calculated: "info", processing: "info", running: "info", inprogress: "info", onleave: "info", submitted: "info",
  rejected: "danger", failed: "danger", cancelled: "danger", canceled: "danger", inactive: "danger",
  absent: "danger", error: "danger", blocked: "danger", terminated: "danger",
  draft: "neutral", excluded: "neutral", disabled: "neutral", closed: "neutral", weekoff: "neutral", holiday: "neutral",
};

export const statusTone = (status) =>
  STATUS_TONES[String(status || "").toLowerCase().replace(/[\s_-]+/g, "")] || "neutral";

/**
 * Coloured status pill with a dot. Picks the tone from the status text
 * (Paid -> success, PENDING_HR -> warning, Failed -> danger ...); `tone`
 * overrides it and `label` overrides the humanised text.
 */
export const StatusPill = ({ status, label, tone, size, className }) => (
  <Badge tone={tone || statusTone(status)} size={size} dot className={className}>
    {label ?? humanize(status)}
  </Badge>
);

export default Badge;
