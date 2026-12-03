import React, { useState } from "react";
import {
  Alert,
  Button,
  DateInput,
  Drawer,
  FormField,
  Grid,
  NumberInput,
  SegmentedControl,
  Select,
  TextInput,
  Textarea,
  useToast,
} from "../../../../ui";
import { salaryAdvanceApiService } from "../../../../services/salaryAdvanceApiService";
import useEmployeeOptions from "../useEmployeeOptions";
import { ADVANCE_HELP, INSTALLMENT_MODES, currentMonth, installmentBody, installmentHint, toNumber, today } from "./advanceUtils";
import styles from "./Advances.module.css";

const blank = () => ({
  employeeId: null,
  amount: "",
  givenOn: today(),
  reason: "",
  recoveryStart: currentMonth(),
  mode: "amount",
  installment: "",
  notes: "",
});

const NewAdvanceDrawer = ({ open, onClose, onCreated }) => {
  const toast = useToast();
  const { options, loading } = useEmployeeOptions();
  const [form, setForm] = useState(blank);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const setInput = (key) => (e) => set(key)(e.target.value);

  const errors = {
    employeeId: !form.employeeId && "Choose an employee",
    amount: !(toNumber(form.amount) > 0) && "Enter the amount given",
    givenOn: !form.givenOn && "Enter the date",
    reason: !form.reason.trim() && "Enter a reason",
    recoveryStart: !form.recoveryStart && "Enter the first recovery month",
    installment: !(toNumber(form.installment) > 0) && (form.mode === "count" ? "Enter the number of installments" : "Enter the monthly amount"),
  };
  const show = (key) => (tried ? errors[key] || undefined : undefined);

  const close = () => {
    if (saving) return;
    setForm(blank());
    setTried(false);
    setError("");
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    setError("");
    try {
      const created = await salaryAdvanceApiService.create({
        employee_id: form.employeeId,
        amount: toNumber(form.amount),
        given_on: form.givenOn,
        reason: form.reason.trim(),
        recovery_start: form.recoveryStart,
        ...installmentBody(form.mode, form.installment),
        notes: form.notes.trim() || null,
      });
      toast.success("Advance recorded.");
      setForm(blank());
      setTried(false);
      onCreated(created);
    } catch (err) {
      setError(err.message || "Could not save the advance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={close}
      title="New salary advance"
      subtitle="Recorded now, recovered through payroll."
      footer={
        <>
          <Button onClick={close} disabled={saving}>Cancel</Button>
          <Button type="submit" form="new-advance-form" variant="primary" loading={saving}>Save advance</Button>
        </>
      }
    >
      <form id="new-advance-form" onSubmit={submit} noValidate className={styles.stack}>
        <Alert tone="info">{ADVANCE_HELP}</Alert>
        {error && <Alert tone="danger">{error}</Alert>}
        <FormField label="Employee" required error={show("employeeId")}>
          <Select
            options={options}
            value={form.employeeId}
            onChange={set("employeeId")}
            isLoading={loading}
            placeholder="Search by name or code"
            isClearable
          />
        </FormField>
        <Grid columns={2} gap="var(--space-4)">
          <FormField label="Amount" required error={show("amount")}>
            <NumberInput prefix="₹" min={0} value={form.amount} onChange={setInput("amount")} />
          </FormField>
          <FormField label="Given on" required error={show("givenOn")}>
            <DateInput value={form.givenOn} onChange={setInput("givenOn")} />
          </FormField>
        </Grid>
        <FormField label="Reason" required error={show("reason")}>
          <TextInput value={form.reason} onChange={setInput("reason")} placeholder="e.g. Medical expenses" />
        </FormField>
        <FormField label="Recovery starts" required error={show("recoveryStart")} help="First payroll month the deduction is taken.">
          <TextInput type="month" value={form.recoveryStart} onChange={setInput("recoveryStart")} />
        </FormField>
        <SegmentedControl size="sm" ariaLabel="Recovery plan" options={INSTALLMENT_MODES} value={form.mode} onChange={set("mode")} />
        <FormField
          label={form.mode === "count" ? "Number of installments" : "Monthly installment"}
          required
          error={show("installment")}
          help={installmentHint(form.amount, form.mode, form.installment) || undefined}
        >
          <NumberInput
            prefix={form.mode === "count" ? undefined : "₹"}
            suffix={form.mode === "count" ? "months" : undefined}
            min={0}
            step={form.mode === "count" ? 1 : "any"}
            value={form.installment}
            onChange={setInput("installment")}
          />
        </FormField>
        <FormField label="Notes" optional>
          <Textarea value={form.notes} onChange={setInput("notes")} />
        </FormField>
      </form>
    </Drawer>
  );
};

export default NewAdvanceDrawer;
