// Add / edit pay schedule, in a drawer. Validation and payload shape match the API service.
import React, { useEffect, useState } from "react";
import { payrollApiService } from "../../../../services/payrollApiService";
import { Button, DateInput, Drawer, FormField, NumberInput, Select, TextInput, Textarea, Toggle } from "../../../../ui";
import { FullRow } from "../../../Shared/FormLayout";
import SetupFormSection from "../SetupFormSection";
import AppliesToFields from "./AppliesToFields";
import PaymentDayFields from "./PaymentDayFields";
import { FREQUENCY_OPTIONS, HOLIDAY_OPTIONS, initScheduleForm, paymentRuleFor, toSchedulePayload, validateSchedule } from "./scheduleForm";

const FORM_ID = "pay-schedule-form";

const PayScheduleForm = ({ initialData, onSave, onCancel, mode, saving }) => {
  const [formData, setFormData] = useState(() => initScheduleForm(initialData));
  const [departments, setDepartments] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loadingRefs, setLoadingRefs] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    setFormData(initScheduleForm(initialData));
    setFormError(null);
  }, [initialData]);

  const appliesToMode = formData.appliesToMode;
  const deptCount = departments.length;
  const locCount = locations.length;
  useEffect(() => {
    if (appliesToMode !== "Specific" || (deptCount > 0 && locCount > 0)) return;
    setLoadingRefs(true);
    Promise.all([
      deptCount === 0 ? payrollApiService.getDepartments() : null,
      locCount === 0 ? payrollApiService.getLocations() : null,
    ])
      .then(([fetchedDepts, fetchedLocs]) => {
        if (fetchedDepts) setDepartments(fetchedDepts);
        if (fetchedLocs) setLocations(fetchedLocs);
      })
      .catch((err) => {
        console.error("Error fetching reference data:", err);
        setFormError({ field: "refs", message: "Could not load departments/locations." });
      })
      .finally(() => setLoadingRefs(false));
  }, [appliesToMode, deptCount, locCount]);

  const errorFor = (field) => (formError?.field === field ? formError.message : undefined);
  const setField = (name, value) => setFormData((prev) => ({ ...prev, [name]: value }));
  const handleChange = (e) => setField(e.target.name, e.target.value);

  const handlePaymentRuleChange = (rulePart) =>
    setFormData((prev) => ({ ...prev, paymentDayRule: { ...prev.paymentDayRule, ...rulePart } }));

  const handleFrequencyChange = (newFrequency) =>
    setFormData((prev) => ({ ...prev, payFrequency: newFrequency, paymentDayRule: paymentRuleFor(newFrequency) }));

  const handleAppliesToCheckboxChange = (e, categoryType) => {
    const { value, checked } = e.target;
    setFormData((prev) => {
      const current = prev.appliesTo[categoryType] || [];
      const next = checked ? (current.includes(value) ? current : [...current, value]) : current.filter((id) => id !== value);
      return { ...prev, appliesTo: { ...prev.appliesTo, [categoryType]: next } };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = validateSchedule(formData);
    setFormError(problem);
    if (problem) {
      document.getElementById(problem.field)?.focus();
      return;
    }
    onSave(toSchedulePayload(formData));
  };

  const processingDayLabel =
    formData.holidayAdjustment === "After" ? "Process business days after payday" : "Process business days before payday";

  return (
    <Drawer
      open
      size="lg"
      onClose={onCancel}
      title={mode === "add" ? "Add pay schedule" : "Edit pay schedule"}
      subtitle={mode === "add" ? "Set when and how often a group is paid" : initialData?.scheduleName}
      footer={
        <>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" form={FORM_ID} variant="primary" loading={saving}>
            {mode === "add" ? "Add schedule" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit}>
        <SetupFormSection title="Schedule">
          <FormField label="Schedule name" required error={errorFor("scheduleName")}>
            <TextInput id="scheduleName" name="scheduleName" value={formData.scheduleName} onChange={handleChange} required data-autofocus />
          </FormField>
          <FormField label="Pay frequency" required error={errorFor("payFrequency")}>
            <Select id="payFrequency" options={FREQUENCY_OPTIONS} value={formData.payFrequency} onChange={handleFrequencyChange} />
          </FormField>
          <PaymentDayFields
            frequency={formData.payFrequency}
            rule={formData.paymentDayRule}
            onChange={handlePaymentRuleChange}
            errorFor={errorFor}
          />
          <FormField label="Effective from" help="First pay date under this schedule">
            <DateInput name="firstEffectivePayDate" value={formData.firstEffectivePayDate || ""} onChange={handleChange} />
          </FormField>
        </SetupFormSection>

        <SetupFormSection title="Processing">
          <FormField label="Holiday adjustment" required help="When payday falls on a holiday">
            <Select
              id="holidayAdjustment"
              options={HOLIDAY_OPTIONS}
              value={formData.holidayAdjustment}
              onChange={(v) => setField("holidayAdjustment", v)}
            />
          </FormField>
          <FormField label={processingDayLabel}>
            <NumberInput name="processingDayOffset" min="0" step="1" value={formData.processingDayOffset ?? ""} onChange={handleChange} suffix="days" />
          </FormField>
        </SetupFormSection>

        <SetupFormSection title="Applies to" description="Employees paid on this schedule">
          <FullRow>
            <AppliesToFields
              mode={formData.appliesToMode}
              appliesTo={formData.appliesTo}
              departments={departments}
              locations={locations}
              loading={loadingRefs}
              error={errorFor("appliesTo")}
              refsError={errorFor("refs")}
              onModeChange={(m) => setField("appliesToMode", m)}
              onToggle={handleAppliesToCheckboxChange}
            />
          </FullRow>
        </SetupFormSection>

        <SetupFormSection title="Notes and status">
          <FullRow>
            <FormField label="Notes / description" optional>
              <Textarea name="description" value={formData.description || ""} onChange={handleChange} rows={3} />
            </FormField>
          </FullRow>
          <FormField label="Status">
            <Toggle
              checked={formData.isActive}
              onChange={(checked) => setField("isActive", checked)}
              label={formData.isActive ? "Active" : "Inactive"}
            />
          </FormField>
        </SetupFormSection>
      </form>
    </Drawer>
  );
};

export default PayScheduleForm;
