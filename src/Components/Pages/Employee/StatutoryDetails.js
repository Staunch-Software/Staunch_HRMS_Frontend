// Statutory & Other step of the Add/Edit Employee wizard: employment type,
// PF/ESI/insurance, Aadhaar, education, apprenticeship/contract and client
// assignment. Every field here is optional.
import React, { useState } from "react";
import { DateInput, FormField, Select, TextInput, Textarea } from "../../../ui";
import { FullRow } from "../../Shared/FormLayout";
import { keepsMaskedValue, revealSuffix } from "./RevealButton";
import { StepFooter, StepSection, WizardStep } from "./WizardStep";
import { EMPLOYMENT_TYPES, YES_NO } from "./employeeFormOptions";

// Keeps an imported value visible even if it isn't one of the standard options.
const optionsWithCurrent = (options, current) =>
  (current && !options.includes(current) ? [...options, current] : options).map((v) => ({ value: v, label: v }));

const StatutoryDetailsForm = ({ data, updateData, onNext, onBack, masked }) => {
  const [errors, setErrors] = useState({});

  const setField = (name, value) => {
    updateData(name, value);
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };
  const handleChange = (e) => setField(e.target.name, e.target.value);

  const validate = () => {
    const tempErrors = {};
    const aadhaar = (data.aadhaarNumber || "").replace(/\s/g, "");
    if (aadhaar && !keepsMaskedValue(masked, data, "aadhaarNumber") && !/^[0-9]{12}$/.test(aadhaar)) {
      tempErrors.aadhaarNumber = "Aadhaar should be 12 digits.";
    }
    if (data.stipendAmount && isNaN(parseFloat(data.stipendAmount))) {
      tempErrors.stipendAmount = "Stipend must be a number.";
    }
    if (data.contractStartDate && data.contractEndDate && data.contractEndDate < data.contractStartDate) {
      tempErrors.contractEndDate = "Contract end date is before the start date.";
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const textInput = (name, label, props = {}) => (
    <FormField label={label} error={errors[name]}>
      <TextInput id={name} name={name} value={data[name] || ""} onChange={handleChange}
        suffix={revealSuffix(masked, data, name, label)} {...props} />
    </FormField>
  );
  const dateInput = (name, label) => (
    <FormField label={label} error={errors[name]}>
      <DateInput id={name} name={name} value={data[name] || ""} onChange={handleChange} />
    </FormField>
  );
  const selectInput = (name, label, options) => (
    <FormField label={label}>
      <Select inputId={name} name={name} options={optionsWithCurrent(options, data[name])} value={data[name] || null}
        placeholder="Not specified" isClearable onChange={(value) => setField(name, value || "")} />
    </FormField>
  );

  return (
    <WizardStep footer={<StepFooter onBack={onBack} onNext={() => validate() && onNext()} note={null} />}>
      <StepSection title="Employment" subtitle="All fields on this step are optional">
        {selectInput("employmentType", "Employment type", EMPLOYMENT_TYPES)}
        {textInput("aadhaarNumber", "Aadhaar number", { maxLength: 14, inputMode: "numeric" })}
      </StepSection>
      <StepSection title="Statutory" subtitle="Provident fund, ESI and insurance">
        {selectInput("pfApplicable", "PF applicable", YES_NO)}
        {textInput("uanNumber", "PF UAN number")}
        {selectInput("esiApplicable", "ESI applicable", YES_NO)}
        {textInput("esiNumber", "ESI number")}
        {selectInput("insuranceApplicable", "Insurance", YES_NO)}
      </StepSection>
      <StepSection title="Education">
        {textInput("highestQualification", "Highest qualification")}
        {textInput("certifications", "Professional certifications")}
        {textInput("yearOfPassing", "Year of passing")}
        {textInput("university", "University / institution")}
      </StepSection>
      <StepSection title="Apprenticeship / contract">
        {textInput("apprenticeshipType", "Apprenticeship type")}
        {textInput("enrollmentId", "Enrollment ID")}
        {textInput("contractNo", "Contract no.")}
        {textInput("stipendAmount", "Stipend amount", { inputMode: "decimal", placeholder: "e.g., 15000" })}
        {dateInput("contractStartDate", "Contract start date")}
        {dateInput("contractEndDate", "Contract end date")}
      </StepSection>
      <StepSection title="Client & location" columns={3}>
        {textInput("geographicLocation", "Geographic location")}
        {textInput("client", "Client")}
        {textInput("clientBranch", "Client branch")}
        <FullRow>
          <FormField label="Remarks">
            <Textarea id="remarks" name="remarks" value={data.remarks || ""} onChange={handleChange} rows={3} />
          </FormField>
        </FullRow>
      </StepSection>
    </WizardStep>
  );
};

export default StatutoryDetailsForm;
