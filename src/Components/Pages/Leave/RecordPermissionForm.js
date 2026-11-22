// HR records a permission on behalf of an employee (optionally over the limits).
import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import { Grid } from "../../../ui/PageHeader";
import FormField from "../../../ui/FormField";
import Select from "../../../ui/Select";
import DateInput from "../../../ui/DateInput";
import TimeInput from "../../../ui/TimeInput";
import TextInput from "../../../ui/TextInput";
import Checkbox from "../../../ui/Checkbox";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { Warnings, employeeLabel } from "./LeaveShared";
import { formatDate, formatTime, leaveApiService, minutesBetween, todayIso } from "../../../services/leaveApiService";

const emptyPermission = () => ({
  employee_id: "", date: todayIso(), from_time: "09:30", to_time: "10:30", reason: "", comment: "", override_limits: false,
});

const RecordPermissionForm = ({ employees }) => {
  const [form, setForm] = useState(emptyPermission);
  const [allowance, setAllowance] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const minutes = minutesBetween(form.from_time, form.to_time);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value ?? "" }));
  const input = (key) => (e) => set(key)(e.target.value);

  useEffect(() => {
    setAllowance(null);
    if (!form.employee_id || !form.date) return undefined;
    let alive = true;
    leaveApiService.hr
      .permissionAllowance(form.employee_id, form.date)
      .then((data) => alive && setAllowance(data))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [form.employee_id, form.date, result]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!form.employee_id) return setError("Choose the employee.");
    if (minutes <= 0) return setError("The end time must be after the start time.");
    setBusy(true);
    try {
      setResult(await leaveApiService.hr.recordPermission({ ...form, employee_id: Number(form.employee_id) }));
    } catch (err) {
      setError(err.message || "Could not record the permission.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.formStack} onSubmit={submit} noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      {result && (
        <Alert tone="success" title="Permission recorded">
          {result.employee_name} on {formatDate(result.date)}, {formatTime(result.from_time)}-{formatTime(result.to_time)} (
          {result.minutes} min).
        </Alert>
      )}
      {result && <Warnings items={result.warnings} />}
      <Grid min={200}>
        <FormField label="Employee" required>
          <Select placeholder="Select employee" options={employees.map((emp) => ({ value: emp.id, label: employeeLabel(emp) }))}
            value={form.employee_id} onChange={set("employee_id")} />
        </FormField>
        <FormField label="Date"><DateInput value={form.date} onChange={input("date")} /></FormField>
        <FormField label="From"><TimeInput value={form.from_time} onChange={input("from_time")} /></FormField>
        <FormField label="To"><TimeInput value={form.to_time} onChange={input("to_time")} /></FormField>
        <FormField label="Reason" optional><TextInput value={form.reason} onChange={input("reason")} maxLength={1000} /></FormField>
        <FormField label="HR comment" optional><TextInput value={form.comment} onChange={input("comment")} maxLength={1000} /></FormField>
      </Grid>
      <div className={styles.preview} role="status">
        <strong>{minutes > 0 ? `${minutes} minutes` : "Enter a valid time range"}</strong>
        {allowance && (
          <span>
            {allowance.month}: {allowance.used_count} of {allowance.max_per_month} used, {allowance.remaining_minutes} of{" "}
            {allowance.monthly_minutes} minutes left, max {allowance.max_minutes_each} per permission
          </span>
        )}
      </div>
      <Checkbox
        checked={form.override_limits}
        onChange={(e) => setForm((f) => ({ ...f, override_limits: e.target.checked }))}
        label="Override limits"
        description="Record even if the monthly or per-permission limit is exceeded"
      />
      <div className={styles.formActions}>
        <Button type="submit" variant="primary" iconLeft={Clock} loading={busy}>
          {busy ? "Saving..." : "Record permission"}
        </Button>
      </div>
    </form>
  );
};

export default RecordPermissionForm;
