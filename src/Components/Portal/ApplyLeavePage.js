import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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
import ApplyLeavePreview from "./ApplyLeavePreview";
import { HALF_OPTIONS, addDaysIso, formatDate, formatDays, leaveApiService, todayIso } from "../../services/leaveApiService";

const ApplyLeavePage = () => {
  const [types, setTypes] = useState([]);
  const [rules, setRules] = useState(null);
  const [form, setForm] = useState({ leave_type_id: "", from_date: "", from_half: "FULL", to_date: "", to_half: "FULL", reason: "" });
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [busy, setBusy] = useState(false);
  const single = form.from_date === form.to_date;
  const earliest = rules ? addDaysIso(todayIso(), rules.min_notice_days) : todayIso();

  useEffect(() => {
    Promise.all([leaveApiService.me.leaveTypes(), leaveApiService.me.leaveRules()])
      .then(([typeRows, ruleData]) => {
        setTypes(typeRows || []);
        setRules(ruleData);
        const start = addDaysIso(todayIso(), ruleData.min_notice_days);
        setForm((f) => ({ ...f, leave_type_id: typeRows?.[0]?.id || "", from_date: start, to_date: start }));
      })
      .catch((err) => setError(err.message || "Could not load leave types."));
  }, []);

  const selectedType = useMemo(() => types.find((t) => String(t.id) === String(form.leave_type_id)), [types, form.leave_type_id]);

  useEffect(() => {
    setPreview(null);
    if (!form.leave_type_id || !form.from_date || !form.to_date) return undefined;
    let alive = true;
    leaveApiService.me
      .previewLeave({ leaveTypeId: form.leave_type_id, from: form.from_date, to: form.to_date, fromHalf: form.from_half,
        toHalf: single ? form.from_half : form.to_half })
      .then((data) => alive && setPreview(data))
      .catch((err) => alive && setPreview({ errors: [err.message] }));
    return () => {
      alive = false;
    };
  }, [form.leave_type_id, form.from_date, form.to_date, form.from_half, form.to_half, single]);

  const update = (key) => (value) =>
    setForm((f) => {
      const next = { ...f, [key]: value ?? "" };
      if (key === "leave_type_id") {
        next.from_half = "FULL";
        next.to_half = "FULL";
      }
      if (key === "from_date" && (!f.to_date || f.to_date < value)) next.to_date = value;
      if ((key === "from_date" || key === "to_date") && next.from_date !== next.to_date && next.from_half === "FIRST_HALF") {
        next.from_half = "FULL";
      }
      return next;
    });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);
    if (!form.leave_type_id) return setError("Choose a leave type.");
    if (!form.from_date || !form.to_date) return setError("Choose the leave dates.");
    if (form.to_date < form.from_date) return setError("The end date must be on or after the start date.");
    if (!form.reason.trim()) return setError("Please give a reason.");
    setBusy(true);
    try {
      const saved = await leaveApiService.me.applyLeave({
        leave_type_id: Number(form.leave_type_id), from_date: form.from_date, from_half: form.from_half,
        to_date: form.to_date, to_half: single ? form.from_half : form.to_half, reason: form.reason.trim(),
      });
      setSuccess(saved);
      setForm((f) => ({ ...f, reason: "" }));
    } catch (err) {
      setError(err.message || "Could not submit the leave request.");
    } finally {
      setBusy(false);
    }
  };

  const shortage =
    preview && !preview.errors?.length && preview.tracks_balance && selectedType && !selectedType.allow_negative_balance
      ? Number(preview.days) > Number(preview.available)
      : false;
  const noHalf = selectedType && !selectedType.allow_half_day;

  return (
    <Page>
      <PageHeader subtitle="Plan your time off. Requests go for approval before the leave starts." />
      {rules?.notice_start_date && (
        <Alert tone="warning" title="Notice period">
          Your notice period starts on {formatDate(rules.notice_start_date)}. Most leave types cannot be taken from that date.
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      {success && (
        <Alert tone="success" title="Leave request submitted" action={<Button size="sm" to="/portal/requests">View my requests</Button>}>
          {formatDays(success.days)} day(s); it is now {success.step.toLowerCase()}.
        </Alert>
      )}
      <div className={styles.row}>
        <Card title="New leave request">
          <form className={cards.formStack} onSubmit={submit} noValidate>
            <Grid min={200}>
              <FormField label="Leave type" required>
                <Select isSearchable={false} options={types.map((t) => ({ value: t.id, label: `${t.name} (${t.code})` }))}
                  value={form.leave_type_id} onChange={update("leave_type_id")} />
              </FormField>
              <FormField label="From" required><DateInput min={earliest} value={form.from_date} onChange={(e) => update("from_date")(e.target.value)} /></FormField>
              <FormField label={single ? "Day" : "First day"}>
                <Select isSearchable={false} isDisabled={noHalf} options={HALF_OPTIONS.filter((o) => single || o.value !== "FIRST_HALF")}
                  value={form.from_half} onChange={update("from_half")} />
              </FormField>
              <FormField label="To" required><DateInput min={form.from_date || earliest} value={form.to_date} onChange={(e) => update("to_date")(e.target.value)} /></FormField>
              {!single && (
                <FormField label="Last day">
                  <Select isSearchable={false} isDisabled={noHalf} options={HALF_OPTIONS.filter((o) => o.value !== "SECOND_HALF")}
                    value={form.to_half} onChange={update("to_half")} />
                </FormField>
              )}
            </Grid>
            <ApplyLeavePreview preview={preview} shortage={shortage} />
            <FormField label="Reason" required>
              <Textarea value={form.reason} onChange={(e) => update("reason")(e.target.value)} maxLength={1000} />
            </FormField>
            <div className={cards.formActions}>
              <Button type="submit" variant="primary" iconLeft={Send} loading={busy} disabled={shortage}>
                {busy ? "Submitting..." : "Submit leave request"}
              </Button>
            </div>
          </form>
        </Card>
        <Card title="How it works">
          <ul className={cards.steps}>
            <li>Leave needs prior approval{rules ? ` and must be applied at least ${rules.min_notice_days} day(s) in advance` : ""}.</li>
            {rules?.auto_approved ? (
              <li>Your leave is approved as soon as you apply; HR is informed.</li>
            ) : (
              <li>
                It goes to{" "}
                {rules?.has_manager
                  ? `your department manager${rules.manager_name ? ` (${rules.manager_name})` : ""}${
                      rules.leave_chain === "MANAGER_ONLY" ? "" : " and then HR"}`
                  : "HR"}{" "}
                for approval.
              </li>
            )}
            <li>For emergency or past leave, contact HR.</li>
            <li>Check your <Link to="/portal/leave-balance">leave balance</Link> before applying.</li>
          </ul>
        </Card>
      </div>
    </Page>
  );
};

export default ApplyLeavePage;
