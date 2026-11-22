// Personal Details step of the Add/Edit Employee wizard.
import React, { useEffect, useState } from "react";
import { DateInput, FormField, Select, TextInput, Textarea } from "../../../ui";
import { FullRow } from "../../Shared/FormLayout";
import { keepsMaskedValue, revealSuffix } from "./RevealButton";
import { StepFooter, StepSection, WizardStep } from "./WizardStep";
import {
  bloodGroupOptions, differentlyAbledOptions, genderOptions, indianStatesOptions, maritalStatusOptions,
  todayIsoDate, withCurrentOption,
} from "./employeeFormOptions";

const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const ageFrom = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const birthDate = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age >= 0 ? age : null;
};

const PersonalDetailsForm = ({ data, updateData, onNext, onBack, masked }) => {
  const [errors, setErrors] = useState({});
  const [calculatedAge, setCalculatedAge] = useState(null);

  useEffect(() => {
    try {
      setCalculatedAge(ageFrom(data.dateOfBirth));
    } catch (error) {
      setCalculatedAge(null);
    }
  }, [data.dateOfBirth]);

  const clearError = (name) => errors[name] && setErrors((prev) => ({ ...prev, [name]: null }));
  const handleInputChange = (e) => {
    updateData(e.target.name, e.target.value);
    clearError(e.target.name);
  };
  const handleSelectChange = (fieldName, value) => {
    updateData(fieldName, value || "");
    clearError(fieldName);
  };

  // Only format checks here: none of these fields is required by the
  // backend, and imported employees often have only some of them.
  const validate = () => {
    const tempErrors = {};
    if (data.dateOfBirth && (calculatedAge === null || calculatedAge < 18)) {
      tempErrors.dateOfBirth = "Employee must be at least 18 years old.";
    }
    if (data.emergencyContactNumber?.trim()) {
      const numbers = data.emergencyContactNumber.split(/[/,]/);
      if (!numbers.every((n) => n.replace(/\D/g, "").length >= 10)) {
        tempErrors.emergencyContactNumber = "Please enter a valid phone number.";
      }
    }
    if (data.personalEmail && !/\S+@\S+\.\S+/.test(data.personalEmail)) {
      tempErrors.personalEmail = "Personal Email is not valid.";
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  // Shown as a hint, not blocking: imported PANs with typos should not prevent editing other details.
  const panWarning =
    data.panNumber && !keepsMaskedValue(masked, data, "panNumber") &&
    !PAN_PATTERN.test(data.panNumber.toUpperCase().replace(/\s/g, ""))
      ? "PAN format looks incorrect (e.g., ABCDE1234F)."
      : null;

  const text = (name, label, props = {}) => (
    <FormField label={label} error={errors[name]} help={props.help}>
      <TextInput id={name} name={name} value={data[name] || ""} onChange={handleInputChange} {...props} help={undefined} />
    </FormField>
  );
  const select = (name, label, options, placeholder) => (
    <FormField label={label} error={errors[name]}>
      <Select inputId={name} name={name} options={options} value={data[name] || null} isClearable
        placeholder={placeholder} onChange={(value) => handleSelectChange(name, value)} />
    </FormField>
  );

  return (
    <WizardStep footer={<StepFooter onBack={onBack} onNext={() => validate() && onNext()} note={null} />}>
      <StepSection title="Personal" subtitle="All fields on this step are optional">
        <FormField label="Date of birth" error={errors.dateOfBirth}>
          <DateInput id="dateOfBirth" name="dateOfBirth" value={data.dateOfBirth || ""} onChange={handleInputChange} max={todayIsoDate()} />
        </FormField>
        <FormField label="Age">
          <TextInput id="ageDisplay" value={calculatedAge !== null ? calculatedAge : "N/A"} readOnly disabled />
        </FormField>
        {text("fatherSpouseName", "Father's / spouse name")}
        <FormField label="PAN" error={panWarning}>
          <TextInput id="panNumber" name="panNumber" value={data.panNumber || ""} onChange={handleInputChange} maxLength="10"
            style={{ textTransform: "uppercase" }} suffix={revealSuffix(masked, data, "panNumber", "PAN")} />
        </FormField>
        {select("maritalStatus", "Marital status", withCurrentOption(maritalStatusOptions, data.maritalStatus), "Select status")}
        {select("gender", "Gender", withCurrentOption(genderOptions, data.gender), "Select gender")}
        {select("bloodGroup", "Blood group", withCurrentOption(bloodGroupOptions, data.bloodGroup), "Select group")}
        {select("differentlyAbled", "Differently abled", differentlyAbledOptions, "Select status")}
        <FullRow>{text("personalEmail", "Personal email", { type: "email" })}</FullRow>
      </StepSection>
      <StepSection title="Permanent address">
        <FullRow>{text("addressLine1", "Address line 1", { help: "House number, street name, building / apartment number" })}</FullRow>
        <FullRow>{text("addressLine2", "Address line 2", { help: "Landmark, additional info (optional)" })}</FullRow>
        {text("city", "City / town")}
        {select("state", "State", withCurrentOption(indianStatesOptions, data.state), "Select state")}
        {text("country", "Country")}
        {text("postalCode", "Postal code")}
        <FullRow>
          <FormField label="Permanent address (full text)" help="As recorded in the employee master file">
            <Textarea id="permanentAddress" name="permanentAddress" value={data.permanentAddress || ""} onChange={handleInputChange} rows={2} />
          </FormField>
        </FullRow>
      </StepSection>
      <StepSection title="Emergency contact" columns={3}>
        {text("emergencyContactName", "Contact name")}
        {text("relation", "Relation")}
        {text("emergencyContactNumber", "Contact number", { type: "tel" })}
      </StepSection>
    </WizardStep>
  );
};

export default PersonalDetailsForm;
