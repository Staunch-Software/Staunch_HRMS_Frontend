import React, { useState } from "react";
import { Alert, Button, DateInput, FormField, Grid, Modal, Select } from "../../../../ui";
import { payrollRunApiService } from "../../../../services/payrollRunApiService";
import styles from "../RunPayrollPage.module.css";

const emptyForm = {
  payScheduleId: "",
  periodStart: "",
  periodEnd: "",
  payDate: "",
  runType: "Regular",
  payGroupId: "",
};

const RUN_TYPES = [
  { value: "Regular", label: "Regular" },
  { value: "OffCycle", label: "Off cycle" },
  { value: "FinalSettlement", label: "Final settlement" },
];

const CreateRunModal = ({ open, onClose, schedules, payGroups, onCreated }) => {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState("");

  const set = (name) => (value) => setForm((prev) => ({ ...prev, [name]: value ?? "" }));
  const setInput = (name) => (e) => set(name)(e.target.value);
  const missing = (name, message) => (attempted && !form[name] ? message : undefined);

  const close = () => {
    setAttempted(false);
    setError("");
    onClose();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.payScheduleId || !form.periodStart || !form.periodEnd || !form.payDate) {
      setAttempted(true);
      setError("Pay schedule, period start/end, and pay date are all required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await payrollRunApiService.createPayrollRun(form);
      setForm(emptyForm);
      setAttempted(false);
      await onCreated(created);
    } catch (err) {
      setError(err.message || "Failed to create payroll run.");
    } finally {
      setSubmitting(false);
    }
  };

  const groupOptions = payGroups
    .filter((g) => g.isActive)
    .map((g) => ({ value: g.id, label: `${g.code} - ${g.name}` }));

  return (
    <Modal
      open={open}
      onClose={close}
      title="Create payroll run"
      subtitle="Pick the schedule and period; you can enter inputs and calculate on the next screen."
      footer={
        <>
          <Button onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-run-form" variant="primary" loading={submitting}>
            Create run
          </Button>
        </>
      }
    >
      <form id="create-run-form" onSubmit={handleCreate} noValidate className={styles.formStack}>
        {error && <Alert tone="danger">{error}</Alert>}
        <Grid min={220} gap="var(--space-4)">
          <FormField label="Pay schedule" required error={missing("payScheduleId", "Choose a pay schedule")}>
            <Select
              options={schedules.map((s) => ({ value: s.id, label: s.scheduleName }))}
              value={form.payScheduleId}
              onChange={set("payScheduleId")}
              placeholder="Select a pay schedule"
            />
          </FormField>
          <FormField label="Run type">
            <Select options={RUN_TYPES} value={form.runType} onChange={set("runType")} isSearchable={false} />
          </FormField>
          <FormField label="Period start" required error={missing("periodStart", "Enter the period start")}>
            <DateInput value={form.periodStart} onChange={setInput("periodStart")} />
          </FormField>
          <FormField label="Period end" required error={missing("periodEnd", "Enter the period end")}>
            <DateInput value={form.periodEnd} onChange={setInput("periodEnd")} />
          </FormField>
          <FormField label="Pay date" required error={missing("payDate", "Enter the pay date")}>
            <DateInput value={form.payDate} onChange={setInput("payDate")} />
          </FormField>
          <FormField label="Pay group" optional help="Leave empty for all employees on the salary-component engine.">
            <Select
              options={groupOptions}
              value={form.payGroupId}
              onChange={set("payGroupId")}
              placeholder="None"
              isClearable
            />
          </FormField>
        </Grid>
      </form>
    </Modal>
  );
};

export default CreateRunModal;
