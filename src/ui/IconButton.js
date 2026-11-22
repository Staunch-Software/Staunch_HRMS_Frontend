import React, { forwardRef } from "react";
import styles from "./Button.module.css";
import { cx, renderIcon } from "./utils";

/**
 * Square icon-only button. `label` is required: it becomes aria-label and the
 * native tooltip.
 * variant: ghost | secondary | primary | soft | danger (default ghost); size: sm | md
 * badge: number shown as a red counter (0 hides it); dot: small red dot
 */
const IconButton = forwardRef(function IconButton(
  { icon, label, variant = "ghost", size = "md", badge, dot = false, title, className, type = "button", ...rest },
  ref
) {
  const count = Number(badge) || 0;
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={title ?? label}
      className={cx(styles.button, styles[variant], styles.iconOnly, size === "sm" && styles.sm, className)}
      {...rest}
    >
      {renderIcon(icon, { className: styles.icon })}
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
      {dot && !count && <span className={cx(styles.badge, styles.dotBadge)} aria-hidden="true" />}
    </button>
  );
});

export default IconButton;
