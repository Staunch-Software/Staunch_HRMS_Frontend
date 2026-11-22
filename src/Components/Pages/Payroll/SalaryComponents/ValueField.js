// Default amount (Fixed Amount) or formula (Percentage/Formula) for earnings and deductions.
import React from "react";
import { FormField, NumberInput, Textarea } from "../../../../ui";
import { FullRow } from "../../../Shared/FormLayout";
import styles from "./SalaryComponents.module.css";

const ValueField = ({ form, error, onInput, formulaPlaceholder, formulaHelp }) => {
  if (form.calculationMethod === "Fixed Amount") {
    return (
      <FormField label="Default amount" error={error} help="Leave blank if specific per employee.">
        <NumberInput
          id="value"
          name="value"
          value={form.value}
          onChange={onInput}
          step="0.01"
          prefix="₹"
          placeholder="Enter amount or leave blank"
        />
      </FormField>
    );
  }
  if (form.calculationMethod !== "Percentage/Formula") return null;
  return (
    <FullRow>
      <FormField label="Formula" required error={error} help={formulaHelp}>
        <Textarea
          id="value"
          name="value"
          value={form.value}
          onChange={onInput}
          rows={3}
          placeholder={formulaPlaceholder}
          className={styles.mono}
        />
      </FormField>
    </FullRow>
  );
};

export default ValueField;
