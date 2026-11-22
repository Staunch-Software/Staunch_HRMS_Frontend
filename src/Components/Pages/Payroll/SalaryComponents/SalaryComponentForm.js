// Add / edit salary component (earning, deduction or reimbursement), in a drawer.
import React, { useEffect, useState } from "react";
import { Button, Drawer } from "../../../../ui";
import BasicInfoSection from "./BasicInfoSection";
import DeductionSection from "./DeductionSection";
import EarningSection from "./EarningSection";
import ReimbursementSection from "./ReimbursementSection";
import { applyFieldChange, initComponentForm, suggestCode, validateComponent } from "./componentForm";
import toComponentPayload from "./componentPayload";

const FORM_ID = "salary-component-form";
const SECTIONS = { Earning: EarningSection, Deduction: DeductionSection, Reimbursement: ReimbursementSection };

const SalaryComponentForm = ({ initialData, componentTypeToAdd, onSave, onCancel, mode, existingCodes = [], saving }) => {
  const [formData, setFormData] = useState(() => initComponentForm(initialData, componentTypeToAdd));
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    setFormData(initComponentForm(initialData, initialData?.componentType || componentTypeToAdd));
    setFormErrors({});
  }, [initialData, componentTypeToAdd]);

  const clearErrors = (...names) => {
    if (names.some((n) => formErrors[n])) {
      setFormErrors((prev) => names.reduce((acc, n) => ({ ...acc, [n]: null }), prev));
    }
  };

  const setField = (name, value) => {
    if (name === "name" && mode === "add") {
      setFormData((prev) => ({ ...prev, name: value, code: suggestCode(value) }));
      clearErrors("name", "code");
      return;
    }
    setFormData((prev) => applyFieldChange(prev, name, value));
    clearErrors(name);
  };

  const handleInput = (e) => setField(e.target.name, e.target.value);

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validateComponent(formData, existingCodes);
    setFormErrors(errors);
    const firstErrorField = Object.keys(errors)[0];
    if (firstErrorField) {
      document.getElementById(firstErrorField)?.focus();
      return;
    }
    onSave(toComponentPayload(formData));
  };

  const type = formData.componentType;
  const TypeSection = SECTIONS[type];
  const sectionProps = { form: formData, errors: formErrors, onField: setField, onInput: handleInput };

  return (
    <Drawer
      open
      size="lg"
      onClose={onCancel}
      title={mode === "add" ? `Add ${type.toLowerCase()}` : `Edit ${type.toLowerCase()}`}
      subtitle={mode === "add" ? "New salary component" : initialData?.name}
      footer={
        <>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" form={FORM_ID} variant="primary" loading={saving}>
            {mode === "add" ? "Add component" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
        <BasicInfoSection {...sectionProps} />
        {TypeSection && <TypeSection {...sectionProps} />}
      </form>
    </Drawer>
  );
};

export default SalaryComponentForm;
