// Earning-only fields: sub-type, taxability, exemption section, calculation method and value.
import React from "react";
import { FormField, TextInput } from "../../../../ui";
import SetupFormSection from "../SetupFormSection";
import OptionField from "./OptionField";
import ValueField from "./ValueField";
import { OPTIONS } from "./componentForm";

const TAXABLE = OPTIONS.isTaxable.filter((o) => o.value !== "Conditional");
const METHODS = OPTIONS.calculationMethod.filter((o) => o.value !== "Slab Based");

const EarningSection = ({ form, errors, onField, onInput }) => {
  const shared = { form, errors, onField };
  return (
    <SetupFormSection title="Earning details">
      <OptionField {...shared} name="earningSubType" label="Earning sub-type" options={OPTIONS.earningSubType} placeholder="Select sub-type" />
      <OptionField {...shared} name="isTaxable" label="Taxability" options={TAXABLE} allOptions={OPTIONS.isTaxable} placeholder="Select taxability" />
      {(form.isTaxable === "No" || form.isTaxable === "Partially Exempt") && (
        <FormField
          label="Tax exemption section"
          required={form.isTaxable === "Partially Exempt"}
          error={errors.taxSection}
          help="E.g. Sec 10(13A)"
        >
          <TextInput id="taxSection" name="taxSection" value={form.taxSection} onChange={onInput} maxLength={50} />
        </FormField>
      )}
      <OptionField {...shared} name="calculationMethod" label="Calculation method" options={METHODS} allOptions={OPTIONS.calculationMethod} placeholder="Select method" />
      <ValueField
        form={form}
        error={errors.value}
        onInput={onInput}
        formulaPlaceholder="e.g. 0.4 * BASIC + 0.1 * HRA_BASIC"
        formulaHelp="Use component codes (e.g. 0.4 * BASIC)."
      />
    </SetupFormSection>
  );
};

export default EarningSection;
