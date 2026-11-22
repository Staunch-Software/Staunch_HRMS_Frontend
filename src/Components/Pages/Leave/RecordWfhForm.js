// HR records work from home on behalf of an employee (approved immediately, may be backdated).
import React, { useEffect, useState } from "react";
import { House } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import { Grid } from "../../../ui/PageHeader";
import FormField from "../../../ui/FormField";
import Select from "../../../ui/Select";
import DateInput from "../../../ui/DateInput";
import TextInput from "../../../ui/TextInput";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { Warnings, employeeLabel } from "./LeaveShared";
import { HALF_OPTIONS, formatDays, todayIso } from "../../../services/leaveApiService";
import { describeWfhRange, wfhApiService } from "../../../services/wfhApiService";

const emptyWfh = () => ({ employee_id: "", from_date: todayIso(), to_date: todayIso(), half: "FULL", reason: "", comment: "" });

const RecordWfhForm = ({ employees }) => {
  const [form, setForm] = useState(emptyWfh);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const single = form.from_date === form.to_date;
  const half = single ? form.half : "FULL";
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value ?? "" }));
  const input = (key) => (e) => set(key)(e.target.value);

  useEffect(() => {
    setPreview(null);
    if (!form.employee_id || !form.from_date || !form.to_date) return undefined;
    let alive = true;
    wfhApiService.hr
      .preview({ employee_id: form.employee_id, from_date: form.from_date, to_date: form.to_date, half })
      .then((data) => alive && setPreview(data))
      .catch((err) => alive && setPreview({ errors: [err.message] }));
    return () => {
      alive = false;
    };
  }, [form.employee_id, form.from_date, form.to_date, half]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!form.employee_id) return setError("Choose the employee.");
    setBusy(true);
    try {
      const saved = await wfhApiService.hr.record({ ...form, half, employee_id: Number(form.employee_id) });
      setResult(saved);
      setForm((f) => ({ ...emptyWfh(), employee_id: f.employee_id }));
    } catch (err) {
      setError(err.message || "Could not record the WFH.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.formStack} onSubmit={submit} noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      {result && (
        <Alert tone="success" title="WFH recorded">
          {result.employee_name}: {describeWfhRange(result)} ({formatDays(result.days)} day(s)).
        </Alert>
      )}
      {result && <Warnings items={result.warnings} />}
      <Grid min={220}>
        <FormField label="Employee" required>
          <Select placeholder="Select employee" options={employees.map((emp) => ({ value: emp.id, label: employeeLabel(emp) }))}
            value={form.employee_id} onChange={set("employee_id")} />
        </FormField>
        <FormField label="From"><DateInput value={form.from_date} onChange={input("from_date")} /></FormField>
        <FormField label="To"><DateInput value={form.to_date} onChange={input("to_date")} /></FormField>
        {single && (
          <FormField label="Day">
            <Select isSearchable={false} options={HALF_OPTIONS} value={form.half} onChange={set("half")} />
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
              <strong>{formatDays(preview.days)} working day(s)</strong>
              <span>Weekly offs and holidays in the range are not counted</span>
            </>
          )}
        </div>
      )}
      <div className={styles.formActions}>
        <Button type="submit" variant="primary" iconLeft={House} loading={busy}>
          {busy ? "Saving..." : "Record WFH"}
        </Button>
      </div>
    </form>
  );
};

export default RecordWfhForm;
