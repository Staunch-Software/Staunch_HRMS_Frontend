// Reimbursement-only fields: taxability, exemption rule, proof and claim limit.
import React from "react";
import { FormField, NumberInput, RadioGroup, TextInput } from "../../../../ui";
import SetupFormSection from "../SetupFormSection";
import OptionField from "./OptionField";
import { OPTIONS } from "./componentForm";

const TAXABLE = OPTIONS.isTaxable.filter((o) => o.value !== "Partially Exempt");
const YES_NO = [
  { value: true, label: "Yes" },
  { value: false, label: "No" },
];

const ReimbursementSection = ({ form, errors, onField, onInput }) => {
  const shared = { form, errors, onField };
  return (
    <SetupFormSection title="Reimbursement details">
      <OptionField
        {...shared}
        name="isTaxable"
        label="Taxability"
        options={TAXABLE}
        allOptions={OPTIONS.isTaxable}
        placeholder="Select taxability"
        help="Conditional: taxable only if proofs are not submitted."
      />
      {(form.isTaxable === "No" || form.isTaxable === "Conditional") && (
        <FormField
          label="Exemption rule / section"
          required={form.isTaxable === "Conditional"}
          error={errors.taxSection}
          help="E.g. Rule 2BB, Sec 10(5)"
        >
          <TextInput id="taxSection" name="taxSection" value={form.taxSection} onChange={onInput} maxLength={50} />
        </FormField>
      )}
      <RadioGroup
        label="Proof required?"
        direction="row"
        options={YES_NO}
        value={form.proofRequired === true}
        onChange={(v) => onField("proofRequired", v)}
      />
      <OptionField {...shared} name="claimLimitType" label="Claim limit type" options={OPTIONS.claimLimitType} placeholder="Select limit type" />
      {form.claimLimitType !== "None" && (
        <FormField label="Claim limit amount" required error={errors.claimLimitAmount}>
          <NumberInput
            id="claimLimitAmount"
            name="claimLimitAmount"
            value={form.claimLimitAmount ?? ""}
            onChange={onInput}
            min="0"
            step="0.01"
            prefix="₹"
            placeholder="Enter limit amount"
          />
        </FormField>
      )}
    </SetupFormSection>
  );
};

export default ReimbursementSection;
