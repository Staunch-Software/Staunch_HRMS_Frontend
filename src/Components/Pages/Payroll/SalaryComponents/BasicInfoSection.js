// Name, code, status, description and payslip order - shared by every component type.
import React from "react";
import { FormField, NumberInput, TextInput, Textarea, Toggle } from "../../../../ui";
import { FullRow } from "../../../Shared/FormLayout";
import SetupFormSection from "../SetupFormSection";
import styles from "./SalaryComponents.module.css";

const BasicInfoSection = ({ form, errors, onField, onInput }) => (
  <SetupFormSection title="Basic information">
    <FormField label="Component name" required error={errors.name}>
      <TextInput id="name" name="name" value={form.name} onChange={onInput} maxLength={100} data-autofocus />
    </FormField>
    <FormField label="Component code" required error={errors.code} help="Unique code (A-Z, 0-9, _).">
      <TextInput
        id="code"
        name="code"
        value={form.code}
        onChange={onInput}
        maxLength={15}
        inputClassName={styles.upper}
      />
    </FormField>
    <FormField label="Payslip display order" optional error={errors.payslipOrder} help="Lower numbers appear first on the payslip.">
      <NumberInput id="payslipOrder" name="payslipOrder" value={form.payslipOrder ?? ""} onChange={onInput} min="1" step="1" placeholder="e.g. 10" />
    </FormField>
    <FormField label="Status">
      <Toggle
        checked={form.status === true}
        onChange={(checked) => onField("status", checked)}
        label={form.status === true ? "Active" : "Inactive"}
      />
    </FormField>
    <FullRow>
      <FormField label="Description" optional>
        <Textarea id="description" name="description" value={form.description || ""} onChange={onInput} rows={2} />
      </FormField>
    </FullRow>
  </SetupFormSection>
);

export default BasicInfoSection;
