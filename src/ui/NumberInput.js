import React, { forwardRef } from "react";
import TextInput from "./TextInput";
import styles from "./Input.module.css";
import { cx } from "./utils";

/**
 * Numeric input (type="number", tabular digits, no spinners). Same props as
 * TextInput plus min / max / step. onChange receives the native event; read
 * e.target.value (a string - convert it yourself, "" means empty).
 */
const NumberInput = forwardRef(function NumberInput({ inputClassName, step = "any", ...rest }, ref) {
  return (
    <TextInput
      ref={ref}
      type="number"
      inputMode="decimal"
      step={step}
      inputClassName={cx(styles.number, inputClassName)}
      {...rest}
    />
  );
});

NumberInput.uiField = true;

export default NumberInput;
