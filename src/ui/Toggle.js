import React, { forwardRef } from "react";
import styles from "./Choice.module.css";
import { cx } from "./utils";

/**
 * On/off switch (role="switch").
 * checked; onChange(checked, event) - note: receives the boolean first;
 * label; description; size: sm | md; disabled. Without a label pass aria-label.
 */
const Toggle = forwardRef(function Toggle(
  { checked = false, onChange, label, description, size = "md", disabled, className, invalid, ...rest },
  ref
) {
  return (
    <label className={cx(styles.choice, size === "sm" && styles.toggleSm, disabled && styles.disabled, className)}>
      <input
        ref={ref}
        type="checkbox"
        role="switch"
        className={styles.native}
        checked={checked}
        aria-checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked, e)}
        {...rest}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      {(label || description) && (
        <span className={styles.text}>
          {label && <span>{label}</span>}
          {description && <span className={styles.description}>{description}</span>}
        </span>
      )}
    </label>
  );
});

Toggle.uiField = true;

export default Toggle;
