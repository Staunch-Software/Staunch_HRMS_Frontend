import React, { forwardRef } from "react";
import styles from "./Input.module.css";
import { cx } from "./utils";

/** Multi-line text. Native <textarea> props pass through; rows default 3; invalid: red border. */
const Textarea = forwardRef(function Textarea({ invalid, disabled, rows = 3, className, ...rest }, ref) {
  return (
    <div className={cx(styles.control, invalid && styles.invalid, disabled && styles.disabled, className)}>
      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cx(styles.input, styles.textarea)}
        {...rest}
      />
    </div>
  );
});

Textarea.uiField = true;

export default Textarea;
