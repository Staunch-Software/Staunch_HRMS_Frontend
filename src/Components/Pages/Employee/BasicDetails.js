// Basic Details step of the Add/Edit Employee wizard.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, DateInput, FormField, Select, TextInput } from "../../../ui";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { StepFooter, StepSection, WizardStep } from "./WizardStep";
import useBasicDetailsOptions from "./useBasicDetailsOptions";
import {
  ADD_NEW_DEPARTMENT_VALUE, ADD_NEW_DESIGNATION_VALUE, ADD_NEW_LOCATION_VALUE, NO_ITEMS_MESSAGE_VALUE,
  SELECT_DEPT_FIRST_VALUE, formatAddNewOption, todayIsoDate,
} from "./employeeFormOptions";

const BasicDetailsForm = ({ data, updateData, onNext, onCancel, departments = [], designations = [], locations = [],
  isLoadingReferenceData, referenceDataError }) => {
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const { employees } = useEmployees();
  const { managerOptions, selectedDepartmentId, locationOptions, departmentOptions, designationOptions } =
    useBasicDetailsOptions({ data, employees, locations, departments, designations });

  const clearError = (name) => errors[name] && setErrors((prev) => ({ ...prev, [name]: null }));

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    updateData(name, name === "employeeId" ? value.toUpperCase() : value);
    clearError(name);
  };

  const handleSelectChange = (fieldName, selectedOption) => {
    const value = selectedOption ? selectedOption.value : "";
    const prevValue = data ? data[fieldName] : undefined;
    if ([NO_ITEMS_MESSAGE_VALUE, SELECT_DEPT_FIRST_VALUE].includes(value)) return;
    if (value === ADD_NEW_LOCATION_VALUE) return navigate("/app/locations/add");
    if (value === ADD_NEW_DESIGNATION_VALUE) {
      return navigate("/app/organisation/designations/add", { state: { departmentId: selectedDepartmentId } });
    }
    if (value === ADD_NEW_DEPARTMENT_VALUE) return navigate("/app/organisation/departments/add");
    updateData(fieldName, value);
    if (fieldName === "department" && value !== prevValue) {
      updateData("designation", "");
      clearError("designation");
    }
    clearError(fieldName);
  };

  // Required: first name, employee ID and date of joining. Everything else
  // is optional (imported employees often lack email/department/etc.) and
  // only format-checked when filled in.
  const validate = () => {
    const tempErrors = {};
    const d = data || {};
    if (!d.firstName?.trim()) tempErrors.firstName = "First Name is required.";
    if (!d.employeeId?.trim()) tempErrors.employeeId = "Employee ID is required.";
    if (!d.dateOfJoining) tempErrors.dateOfJoining = "Date of Joining is required.";
    if (d.workEmail?.trim() && !/\S+@\S+\.\S+/.test(d.workEmail)) tempErrors.workEmail = "Please enter a valid email address.";
    if (d.mobileNumber?.trim()) {
      const numbers = d.mobileNumber.split(/[/,]/);
      if (!numbers.every((n) => n.replace(/\D/g, "").length >= 10)) {
        tempErrors.mobileNumber = "Enter a valid phone number (min. 10 digits).";
      }
    }
    if (d.department && d.designation) {
      const selectedDeptId = departments.find((dep) => dep.name === d.department)?.id;
      const valid = designations.some((des) => des.name === d.designation && des.departmentId === selectedDeptId);
      if (!valid) tempErrors.designation = "Selected designation not valid for chosen department.";
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const text = (name, label, props = {}) => (
    <FormField label={label} required={props.required} error={errors[name]}>
      <TextInput id={name} name={name} value={data?.[name] || ""} onChange={handleInputChange} {...props} required={undefined} />
    </FormField>
  );
  const select = (name, label, options, props = {}) => (
    <FormField label={label} error={errors[name]}>
      <Select inputId={name} name={name} options={options} value={data?.[name] || null} isClearable
        onChange={(value, option) => handleSelectChange(name, option)} formatOptionLabel={formatAddNewOption} {...props} />
    </FormField>
  );

  return (
    <WizardStep
      onSubmit={() => validate() && onNext()}
      footer={<StepFooter onCancel={onCancel} submit />}
    >
      {referenceDataError && (
        <Alert tone="danger" title="Reference data could not be loaded">{referenceDataError}</Alert>
      )}
      <StepSection title="Identity" subtitle="Name, employee ID and joining date" columns={3}>
        {text("firstName", "First name", { required: true, autoComplete: "given-name" })}
        {text("middleName", "Middle name", { autoComplete: "additional-name" })}
        {text("lastName", "Last name", { autoComplete: "family-name" })}
        {text("employeeId", "Employee ID", { required: true, autoComplete: "off", style: { textTransform: "uppercase" } })}
        <FormField label="Date of joining" required error={errors.dateOfJoining}>
          <DateInput id="dateOfJoining" name="dateOfJoining" value={data?.dateOfJoining || ""}
            onChange={handleInputChange} max={todayIsoDate()} />
        </FormField>
      </StepSection>
      <StepSection title="Contact" subtitle="Work email and phone">
        {text("workEmail", "Work email", { type: "email", autoComplete: "email" })}
        {text("mobileNumber", "Mobile number", { type: "tel", autoComplete: "tel", placeholder: "e.g., +91 98765 43210" })}
      </StepSection>
      <StepSection title="Placement" subtitle="Where the employee works and who they report to">
        {select("workLocation", "Work location", locationOptions, {
          placeholder: "Select or add location", isLoading: isLoadingReferenceData, isDisabled: isLoadingReferenceData,
        })}
        {select("department", "Department", departmentOptions, { placeholder: "Select or add department" })}
        {select("designation", "Designation", designationOptions, {
          placeholder: !selectedDepartmentId ? "Select department first" : "Select or add designation",
          isDisabled: !selectedDepartmentId,
        })}
        <FormField label="Reporting manager" help="Informational. Leave, permission and WFH approvals go to the department manager.">
          <Select inputId="reportingManagerId" name="reportingManagerId" options={managerOptions} isClearable
            value={data?.reportingManagerId ? String(data.reportingManagerId) : null}
            onChange={(value) => updateData("reportingManagerId", value || "")}
            placeholder="Search by name or employee ID" noOptionsMessage={() => "No matching employees"} />
        </FormField>
        <FormField label="Notice start date" optional>
          <DateInput id="noticeStartDate" name="noticeStartDate" value={data?.noticeStartDate || ""} onChange={handleInputChange} />
        </FormField>
      </StepSection>
    </WizardStep>
  );
};

export default BasicDetailsForm;
