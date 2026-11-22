// Deduction-only fields: sub-type, statutory type, calculation method, value / slabs and rounding.
import React from "react";
import { Alert } from "../../../../ui";
import { FullRow } from "../../../Shared/FormLayout";
import SetupFormSection from "../SetupFormSection";
import OptionField from "./OptionField";
import ValueField from "./ValueField";
import { OPTIONS } from "./componentForm";

const DeductionSection = ({ form, errors, onField, onInput }) => {
  const shared = { form, errors, onField };
  return (
    <SetupFormSection title="Deduction details">
      <OptionField {...shared} name="deductionSubType" label="Deduction sub-type" options={OPTIONS.deductionSubType} placeholder="Select sub-type" />
      {form.deductionSubType === "Statutory" && (
        <OptionField
          {...shared}
          name="statutoryType"
          label="Statutory type"
          options={OPTIONS.statutoryType}
          placeholder="Select type"
          isClearable={false}
        />
      )}
      <OptionField {...shared} name="calculationMethod" label="Calculation method" options={OPTIONS.calculationMethod} placeholder="Select method" />
      <ValueField
        form={form}
        error={errors.value}
        onInput={onInput}
        formulaPlaceholder="e.g. 0.12 * PF_WAGES"
        formulaHelp="Use codes (e.g. 0.12 * PF_WAGES)."
      />
      {form.calculationMethod === "Slab Based" && (
        <FullRow>
          <Alert tone="info" title="Slab configuration">
            {form.statutoryType === "PT"
              ? "PT slabs are configured per state in Payroll Settings."
              : "Custom slab configuration UI needed here or link to settings."}
          </Alert>
        </FullRow>
      )}
      <OptionField {...shared} name="roundingRule" label="Rounding rule" options={OPTIONS.roundingRule} placeholder="Select rule" />
    </SetupFormSection>
  );
};

export default DeductionSection;
