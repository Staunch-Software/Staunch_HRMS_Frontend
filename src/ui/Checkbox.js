import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Check, Minus } from "lucide-react";
import styles from "./Choice.module.css";
import { cx } from "./utils";

/**
 * Checkbox with label. checked; onChange(event) - read e.target.checked;
 * label; description (small text under the label); indeterminate; disabled.
 * Without a label pass aria-label.
 */
const Checkbox = forwardRef(function Checkbox(
  { label, description, indeterminate = false, disabled, className, invalid, ...rest },
  ref
) {
  const inputRef = useRef(null);
  useImperativeHandle(ref, () => inputRef.current);
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className={cx(styles.choice, disabled && styles.disabled, className)}>
      <input
        ref={inputRef}
        type="checkbox"
        className={styles.native}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        {...rest}
      />
      <span className={styles.box} aria-hidden="true">
        <Check className={cx(styles.check, styles.checkIcon)} />
        <Minus className={cx(styles.check, styles.minusIcon)} />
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

Checkbox.uiField = true;

export default Checkbox;
