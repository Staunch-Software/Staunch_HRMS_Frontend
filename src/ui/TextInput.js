import React, { forwardRef } from "react";
import styles from "./Input.module.css";
import { cx, renderIcon } from "./utils";

/**
 * Text input. All native <input> props pass through (value, onChange, name, placeholder, type...).
 * iconLeft / iconRight: lucide icon inside the field; prefix / suffix: text addon ("₹", "days")
 * invalid: red border (FormField sets it from `error`); size: sm | md
 * inputClassName: class on the <input>; className: class on the wrapper
 */
const TextInput = forwardRef(function TextInput(
  { iconLeft, iconRight, prefix, suffix, invalid, size = "md", disabled, className, inputClassName, type = "text", ...rest },
  ref
) {
  return (
    <div
      className={cx(
        styles.control,
        invalid && styles.invalid,
        disabled && styles.disabled,
        size === "sm" && styles.sm,
        iconLeft && styles.withIconLeft,
        iconRight && styles.withIconRight,
        className
      )}
    >
      {prefix && <span className={cx(styles.affix, styles.prefix)}>{prefix}</span>}
      {renderIcon(iconLeft, { className: cx(styles.icon, styles.iconLeft) })}
      <input
        ref={ref}
        type={type}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cx(styles.input, inputClassName)}
        {...rest}
      />
      {renderIcon(iconRight, { className: cx(styles.icon, styles.iconRight) })}
      {suffix && <span className={cx(styles.affix, styles.suffix)}>{suffix}</span>}
    </div>
  );
});

TextInput.uiField = true;

export default TextInput;
