import React from "react";
import styles from "./Tabs.module.css";
import { cx, renderIcon } from "./utils";

/**
 * Pill-style option switch ("30 days | 3 months | 1 year").
 * options: [{ value, label, icon? }] or plain strings; value; onChange(value); size: sm | md
 */
const SegmentedControl = ({ options = [], value, onChange, size = "md", className, ariaLabel = "Options" }) => {
  const items = options.map((opt) => (typeof opt === "object" ? opt : { value: opt, label: String(opt) }));
  return (
    <div
      className={cx(styles.segmented, size === "sm" && styles.segmentSm, className)}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={cx(styles.segment, active && styles.segmentActive)}
            onClick={() => !active && onChange?.(item.value)}
          >
            {renderIcon(item.icon, { width: 14, height: 14 })}
            {item.label}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
