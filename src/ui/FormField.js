import React, { useId } from "react";
import { AlertCircle } from "lucide-react";
import styles from "./FormField.module.css";
import { cx } from "./utils";

/**
 * Label + control + help / error text. Wire-up is automatic for a single child:
 * it gets `id` (unless it has one), aria-describedby and aria-invalid; ui
 * controls (TextInput, Select, ...) also get `invalid`.
 * label; required (red asterisk); optional (shows "Optional"); help; error;
 * htmlFor: pass it (and wire id / aria-describedby={`${htmlFor}-error`} yourself) when the
 *   control is wrapped in other markup; FormField then leaves the child untouched;
 * layout: vertical (default) | horizontal (label column on the left)
 */
const FormField = ({ label, required, optional, help, error, htmlFor, layout = "vertical", className, children }) => {
  const autoId = useId();
  // With htmlFor the caller wires the control up itself (e.g. a control inside a wrapper div).
  const only = !htmlFor && React.Children.count(children) === 1 && React.isValidElement(children) ? children : null;
  const id = htmlFor || only?.props.id || only?.props.inputId || `field-${autoId}`;
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;

  let control = children;
  if (only) {
    const extra = { "aria-describedby": describedBy };
    if (!only.props.id && !only.props.inputId) extra.id = id;
    if (only.type?.uiField) extra.invalid = Boolean(error) || only.props.invalid;
    else if (error) extra["aria-invalid"] = true;
    if (required) extra["aria-required"] = true;
    control = React.cloneElement(only, extra);
  }

  return (
    <div className={cx(styles.field, layout === "horizontal" && styles.horizontal, className)}>
      {label && (
        <div className={styles.labelRow}>
          <label htmlFor={id} className={styles.label}>
            {label}
            {required && (
              <span className={styles.required} aria-hidden="true">
                *
              </span>
            )}
          </label>
          {optional && !required && <span className={styles.optional}>Optional</span>}
        </div>
      )}
      {control}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          <AlertCircle className={styles.errorIcon} aria-hidden="true" />
          {error}
        </p>
      )}
      {help && !error && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
      {help && error && (
        <p id={helpId} className="sr-only">
          {help}
        </p>
      )}
    </div>
  );
};

export default FormField;
