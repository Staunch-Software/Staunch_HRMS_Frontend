// HR records leave on behalf of an employee (approved immediately, may be backdated).
import React, { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import { Grid } from "../../../ui/PageHeader";
import FormField from "../../../ui/FormField";
import Select from "../../../ui/Select";
import DateInput from "../../../ui/DateInput";
import TextInput from "../../../ui/TextInput";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { Warnings, employeeLabel } from "./LeaveShared";
import { HALF_OPTIONS, describeLeaveRange, formatDays, leaveApiService, todayIso } from "../../../services/leaveApiService";

const emptyLeave = () => ({
  employee_id: "", leave_type_id: "", from_date: todayIso(), from_half: "FULL", to_date: todayIso(), to_half: "FULL",
  reason: "", comment: "",
});

const RecordLeaveForm = ({ employees, leaveTypes }) => {
  const [form, setForm] = useState(emptyLeave);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const single = form.from_date === form.to_date;
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value ?? "" }));
  const input = (key) => (e) => set(key)(e.target.value);

  useEffect(() => {
    setPreview(null);
    if (!form.employee_id || !form.leave_type_id || !form.from_date || !form.to_date) return undefined;
    let alive = true;
    leaveApiService.hr
      .previewLeave({
        employee_id: form.employee_id, leave_type_id: form.leave_type_id, from_date: form.from_date, to_date: form.to_date,
        from_half: form.from_half, to_half: single ? form.from_half : form.to_half,
      })
      .then((data) => alive && setPreview(data))
      .catch((err) => alive && setPreview({ errors: [err.message] }));
    return () => {
      alive = false;
    };
  }, [form.employee_id, form.leave_type_id, form.from_date, form.to_date, form.from_half, form.to_half, single]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!form.employee_id || !form.leave_type_id) return setError("Choose the employee and the leave type.");
    setBusy(true);
    try {
      const saved = await leaveApiService.hr.recordLeave({
        ...form,
        employee_id: Number(form.employee_id),
        leave_type_id: Number(form.leave_type_id),
        to_half: single ? form.from_half : form.to_half,
      });
      setResult(saved);
      setForm((f) => ({ ...emptyLeave(), employee_id: f.employee_id }));
    } catch (err) {
      setError(err.message || "Could not record the leave.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.formStack} onSubmit={submit} noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      {result && (
        <Alert tone="success" title="Leave recorded">
          {result.leave_type_code} for {result.employee_name}: {describeLeaveRange(result)} ({formatDays(result.days)} day(s)).
        </Alert>
      )}
      {result && <Warnings items={result.warnings} />}
      <Grid min={220}>
        <FormField label="Employee" required>
          <Select placeholder="Select employee" options={employees.map((emp) => ({ value: emp.id, label: employeeLabel(emp) }))}
            value={form.employee_id} onChange={set("employee_id")} />
        </FormField>
        <FormField label="Leave type" required>
          <Select placeholder="Select type" isSearchable={false}
            options={leaveTypes.filter((t) => t.is_active).map((t) => ({ value: t.id, label: `${t.code} - ${t.name}` }))}
            value={form.leave_type_id} onChange={set("leave_type_id")} />
        </FormField>
        <FormField label="From"><DateInput value={form.from_date} onChange={input("from_date")} /></FormField>
        <FormField label={single ? "Day" : "First day"}>
          <Select isSearchable={false} options={HALF_OPTIONS.filter((o) => single || o.value !== "FIRST_HALF")}
            value={form.from_half} onChange={set("from_half")} />
        </FormField>
        <FormField label="To"><DateInput value={form.to_date} onChange={input("to_date")} /></FormField>
        {!single && (
          <FormField label="Last day">
            <Select isSearchable={false} options={HALF_OPTIONS.filter((o) => o.value !== "SECOND_HALF")}
              value={form.to_half} onChange={set("to_half")} />
          </FormField>
        )}
        <FormField label="Reason" optional><TextInput value={form.reason} onChange={input("reason")} maxLength={1000} /></FormField>
        <FormField label="HR comment" optional><TextInput value={form.comment} onChange={input("comment")} maxLength={1000} /></FormField>
      </Grid>
      {preview && (
        <div className={styles.preview} role="status">
          {preview.errors && preview.errors.length > 0 ? (
            <span>{preview.errors.join(" ")}</span>
          ) : (
            <>
              <strong>{formatDays(preview.days)} day(s)</strong>
              {preview.breakdown?.some((d) => d.sandwiched) && <span>Includes sandwiched weekly offs / holidays</span>}
              {preview.tracks_balance && (
                <span>Balance {formatDays(preview.balance)}, available after pending {formatDays(preview.available)}</span>
              )}
            </>
          )}
        </div>
      )}
      <div className={styles.formActions}>
        <Button type="submit" variant="primary" iconLeft={CalendarPlus} loading={busy}>
          {busy ? "Saving..." : "Record leave"}
        </Button>
      </div>
    </form>
  );
};

export default RecordLeaveForm;
