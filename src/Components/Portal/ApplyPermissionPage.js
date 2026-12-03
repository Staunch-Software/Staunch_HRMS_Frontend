import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import styles from "./Portal.module.css";
import cards from "./PortalCards.module.css";
import PageHeader, { Grid, Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import DateInput from "../../ui/DateInput";
import TimeInput from "../../ui/TimeInput";
import Textarea from "../../ui/Textarea";
import PermissionAllowanceCard from "./PermissionAllowanceCard";
import { formatTime, leaveApiService, minutesBetween, todayIso } from "../../services/leaveApiService";

const ApplyPermissionPage = () => {
  const [rules, setRules] = useState(null);
  const [form, setForm] = useState({ date: todayIso(), from_time: "", to_time: "", reason: "" });
  const [allowance, setAllowance] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [busy, setBusy] = useState(false);
  const minutes = minutesBetween(form.from_time, form.to_time);

  useEffect(() => {
    leaveApiService.me
      .leaveRules()
      .then((data) => {
        setRules(data);
        const start = formatTime(data.shift_start) || "09:30";
        const [h, m] = start.split(":").map(Number);
        const end = `${String(h + 1).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        setForm((f) => ({ ...f, from_time: f.from_time || start, to_time: f.to_time || end }));
      })
      .catch((err) => setError(err.message || "Could not load the permission rules."));
  }, []);

  useEffect(() => {
    if (!form.date) return undefined;
    let alive = true;
    leaveApiService.me
      .permissionAllowance(form.date)
      .then((data) => alive && setAllowance(data))
      .catch(() => alive && setAllowance(null));
    return () => {
      alive = false;
    };
  }, [form.date, success]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const localIssues = [];
  if (minutes <= 0 && form.from_time && form.to_time) localIssues.push("The end time must be after the start time.");
  if (allowance && minutes > 0) {
    if (minutes > allowance.max_minutes_each) localIssues.push(`A permission can be at most ${allowance.max_minutes_each} minutes.`);
    if (allowance.remaining_count <= 0) localIssues.push(`You have already used ${allowance.max_per_month} permissions this month.`);
    else if (minutes > allowance.remaining_minutes) localIssues.push(`Only ${allowance.remaining_minutes} minutes are left this month.`);
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);
    if (!form.date || !form.from_time || !form.to_time) return setError("Choose the date and times.");
    if (localIssues.length) return setError(localIssues.join(" "));
    if (!form.reason.trim()) return setError("Please give a reason.");
    setBusy(true);
    try {
      const saved = await leaveApiService.me.applyPermission({ ...form, reason: form.reason.trim() });
      setSuccess(saved);
      setForm((f) => ({ ...f, reason: "" }));
    } catch (err) {
      setError(err.message || "Could not submit the permission request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <PageHeader subtitle="For late arrival or early leaving. Submit before the permission, or on the same day in an emergency." />
      {error && <Alert tone="danger">{error}</Alert>}
      {success && (
        <Alert tone="success" title="Permission request submitted" action={<Button size="sm" to="/portal/requests">View my requests</Button>}>
          {success.minutes} minutes; it is now {success.step.toLowerCase()}.
        </Alert>
      )}
      <div className={styles.row}>
        <Card title="New permission request">
          <form className={cards.formStack} onSubmit={submit} noValidate>
            <Grid min={180}>
              <FormField label="Date" required><DateInput min={todayIso()} value={form.date} onChange={set("date")} /></FormField>
              <FormField label="From" required><TimeInput value={form.from_time} onChange={set("from_time")} /></FormField>
              <FormField label="To" required><TimeInput value={form.to_time} onChange={set("to_time")} /></FormField>
            </Grid>
            <div className={cards.summary} role="status">
              <strong>{minutes > 0 ? `${minutes} minutes` : "Choose a valid time range"}</strong>
              {localIssues.length > 0 && <div className={cards.danger}>{localIssues.join(" ")}</div>}
            </div>
            {rules?.auto_approved && (
              <p className={styles.muted}>It is approved as soon as you submit it; HR is informed.</p>
            )}
            {rules && !rules.auto_approved && (
              <p className={styles.muted}>
                It goes to{" "}
                {rules.permission_has_manager
                  ? `your department manager${rules.permission_manager_name ? ` (${rules.permission_manager_name})` : ""}${
                      rules.permission_chain === "MANAGER_ONLY" ? "" : " and then HR"}`
                  : "HR"}{" "}
                for approval.
              </p>
            )}
            <FormField label="Reason" required>
              <Textarea value={form.reason} onChange={set("reason")} maxLength={1000} />
            </FormField>
            <div className={cards.formActions}>
              <Button type="submit" variant="primary" iconLeft={Send} loading={busy} disabled={localIssues.length > 0}>
                {busy ? "Submitting..." : "Submit permission request"}
              </Button>
            </div>
          </form>
        </Card>
        <PermissionAllowanceCard allowance={allowance} rules={rules} />
      </div>
    </Page>
  );
};

export default ApplyPermissionPage;
