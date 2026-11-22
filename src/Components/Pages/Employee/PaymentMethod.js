// Payment Information step (last step) of the Add/Edit Employee wizard.
import React, { useState } from "react";
import { FormField, TextInput } from "../../../ui";
import { keepsMaskedValue, revealSuffix } from "./RevealButton";
import { StepFooter, StepSection, WizardStep } from "./WizardStep";

const PaymentMethodForm = ({ data, updateData, onSubmit, onBack, masked, saving = false, isEditMode = false }) => {
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    updateData(name, value);
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const tempErrors = {};
    // Bank details are optional, but all-or-nothing: once any field is
    // filled in, all four are needed for the account to be saved.
    const anyBankField = [data.bankName, data.accountHolderName, data.accountNumber, data.ifscCode].some(
      (value) => value && String(value).trim()
    );
    if (!anyBankField) {
      setErrors({});
      return true;
    }
    if (!data.bankName) tempErrors.bankName = "Bank Name is required.";
    if (!data.accountHolderName) tempErrors.accountHolderName = "Account Holder Name is required.";
    if (!data.accountNumber) tempErrors.accountNumber = "Account Number is required.";
    else if (!keepsMaskedValue(masked, data, "accountNumber") && !/^[0-9]+$/.test(data.accountNumber)) {
      tempErrors.accountNumber = "Account Number should only contain digits.";
    }
    if (!data.ifscCode) tempErrors.ifscCode = "IFSC Code is required.";
    else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(data.ifscCode.toUpperCase())) tempErrors.ifscCode = "IFSC Code format seems incorrect.";
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const field = (name, label, props = {}) => (
    <FormField label={label} error={errors[name]}>
      <TextInput id={name} name={name} value={data[name] || ""} onChange={handleInputChange} {...props} />
    </FormField>
  );

  return (
    <WizardStep
      footer={
        <StepFooter
          onBack={onBack}
          onNext={() => validate() && onSubmit()}
          nextLabel={isEditMode ? "Save changes" : "Save employee"}
          final
          loading={saving}
          note={null}
        />
      }
    >
      <StepSection
        title="Bank account"
        subtitle="Used for salary transfer. Optional, but once one field is filled in all four are needed."
      >
        {field("bankName", "Bank name")}
        {field("accountHolderName", "Account holder name")}
        {field("accountNumber", "Account number", {
          inputMode: "numeric",
          suffix: revealSuffix(masked, data, "accountNumber", "account number"),
        })}
        {field("ifscCode", "IFSC code", { style: { textTransform: "uppercase" } })}
      </StepSection>
    </WizardStep>
  );
};

export default PaymentMethodForm;
