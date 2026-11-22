import React, { useId } from "react";
import styles from "./Choice.module.css";
import { cx } from "./utils";

/**
 * Group of radio buttons in a <fieldset>.
 * options: [{ value, label, description?, disabled? }]; value; onChange(value, event)
 * label: group legend; name: defaults to a generated one;
 * direction: column | row (default column); variant: default | cards (bordered option tiles)
 */
const RadioGroup = ({ options = [], value, onChange, label, name, direction = "column", variant = "default", disabled, className, id }) => {
  const autoName = useId();
  const groupName = name || `radio-${autoName}`;
  return (
    <fieldset
      id={id}
      className={cx(styles.group, direction === "row" && styles.row, variant === "cards" && styles.cards, className)}
    >
      {label && <legend className={styles.legend}>{label}</legend>}
      {options.map((opt) => {
        const checked = String(opt.value) === String(value);
        const off = disabled || opt.disabled;
        return (
          <label
            key={opt.value}
            className={cx(styles.choice, styles.radio, checked && styles.choiceChecked, off && styles.disabled)}
          >
            <input
              type="radio"
              className={styles.native}
              name={groupName}
              value={opt.value}
              checked={checked}
              disabled={off}
              onChange={(e) => onChange?.(opt.value, e)}
            />
            <span className={styles.box} aria-hidden="true" />
            <span className={styles.text}>
              <span>{opt.label}</span>
              {opt.description && <span className={styles.description}>{opt.description}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
};

export default RadioGroup;
