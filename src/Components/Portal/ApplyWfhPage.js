import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import styles from "./Portal.module.css";
import cards from "./PortalCards.module.css";
import PageHeader, { Grid, Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import Select from "../../ui/Select";
import DateInput from "../../ui/DateInput";
import Textarea from "../../ui/Textarea";
import { HALF_OPTIONS, addDaysIso, formatDays, todayIso } from "../../services/leaveApiService";
import { wfhApiService } from "../../services/wfhApiService";

const ApplyWfhPage = () => {
  const [rules, setRules] = useState(null);
  const [form, setForm] = useState({ from_date: "", to_date: "", half: "FULL", reason: "" });
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [busy, setBusy] = useState(false);
  const single = form.from_date === form.to_date;
  const half = single ? form.half : "FULL";
  const earliest = rules ? addDaysIso(todayIso(), rules.min_notice_days) : todayIso();

  useEffect(() => {
    wfhApiService.me
      .rules()
      .then((data) => {
        setRules(data);
        const start = addDaysIso(todayIso(), data.min_notice_days);
        setForm((f) => ({ ...f, from_date: start, to_date: start }));
      })
      .catch((err) => setError(err.message || "Could not load the WFH rules."));
  }, []);

  useEffect(() => {
    setPreview(null);
    if (!form.from_date || !form.to_date) return undefined;
    let alive = true;
    wfhApiService.me
      .preview({ from: form.from_date, to: form.to_date, half })
      .then((data) => alive && setPreview(data))
      .catch((err) => alive && setPreview({ errors: [err.message] }));
    return () => {
      alive = false;
    };
  }, [form.from_date, form.to_date, half]);

  const update = (key) => (value) =>
    setForm((f) => {
      const next = { ...f, [key]: value ?? "" };
      if (key === "from_date" && (!f.to_date || f.to_date < value)) next.to_date = value;
      if (next.from_date !== next.to_date) next.half = "FULL";
      return next;
    });

  const previewErrors = preview?.errors || [];

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);
    if (!form.from_date || !form.to_date) return setError("Choose the WFH dates.");
    if (form.to_date < form.from_date) return setError("The end date must be on or after the start date.");
    if (!form.reason.trim()) return setError("Please give a reason.");
    setBusy(true);
    try {
      const saved = await wfhApiService.me.apply({
        from_date: form.from_date, to_date: form.to_date, half, reason: form.reason.trim(),
      });
      setSuccess(saved);
      setForm((f) => ({ ...f, reason: "" }));
    } catch (err) {
      setError(err.message || "Could not submit the WFH request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <PageHeader subtitle="Request to work from home. Approved WFH days count as present without a punch." />
      {error && <Alert tone="danger">{error}</Alert>}
      {success && (
        <Alert tone="success" title="WFH request submitted" action={<Button size="sm" to="/portal/requests">View my requests</Button>}>
          {formatDays(success.days)} day(s); it is now {success.step.toLowerCase()}.
        </Alert>
      )}
      <div className={styles.row}>
        <Card title="New WFH request">
          <form className={cards.formStack} onSubmit={submit} noValidate>
            <Grid min={200}>
              <FormField label="From" required>
                <DateInput min={earliest} value={form.from_date} onChange={(e) => update("from_date")(e.target.value)} />
              </FormField>
              <FormField label="To" required>
                <DateInput min={form.from_date || earliest} value={form.to_date} onChange={(e) => update("to_date")(e.target.value)} />
              </FormField>
              {single && (
                <FormField label="Day">
                  <Select isSearchable={false} options={HALF_OPTIONS} value={form.half} onChange={update("half")} />
                </FormField>
              )}
            </Grid>
            {preview && (
              <div className={cards.summary} role="status">
                {previewErrors.length > 0 ? (
                  <div className={cards.danger}>{previewErrors.join(" ")}</div>
                ) : (
                  <strong>{formatDays(preview.days)} working day(s) from home</strong>
                )}
              </div>
            )}
            <FormField label="Reason" required>
              <Textarea value={form.reason} onChange={(e) => update("reason")(e.target.value)} maxLength={1000} />
            </FormField>
            <div className={cards.formActions}>
              <Button type="submit" variant="primary" iconLeft={Send} loading={busy} disabled={previewErrors.length > 0}>
                {busy ? "Submitting..." : "Submit WFH request"}
              </Button>
            </div>
          </form>
        </Card>
        <Card title="How it works">
          <ul className={cards.steps}>
            <li>WFH needs prior approval{rules ? ` and must be requested at least ${rules.min_notice_days} day(s) in advance` : ""}.</li>
            {rules?.auto_approved ? (
              <li>Your WFH is approved as soon as you submit it; HR is informed.</li>
            ) : (
              <li>
                It goes to{" "}
                {rules?.has_manager
                  ? `your department manager${rules.manager_name ? ` (${rules.manager_name})` : ""}${
                      rules.chain === "MANAGER_ONLY" ? "" : " and then HR"}`
                  : "HR"}{" "}
                for approval.
              </li>
            )}
            <li>Only working days count; weekly offs and holidays in the range are skipped.</li>
            <li>A single day can be a half day; the other half follows your attendance as usual.</li>
            <li>For a past date or an emergency, contact HR.</li>
          </ul>
        </Card>
      </div>
    </Page>
  );
};

export default ApplyWfhPage;
