import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send } from "lucide-react";
import styles from "../Resignation/Resignation.module.css";
import {
  Alert, Button, Card, DateInput, FormField, Page, PageHeader, Skeleton, Textarea, TextInput, formatDate, useToast,
} from "../../ui";
import { FormGrid, FullRow } from "../Shared/FormLayout";
import useConfirm from "../Shared/useConfirm";
import useLoader from "../Resignation/useLoader";
import { resignationApiService } from "../../services/resignationApiService";

const addDays = (iso, days) => {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const Readonly = ({ label, value }) => (
  <FormField label={label}>
    <TextInput value={value || ""} readOnly aria-readonly="true" />
  </FormField>
);

const RaiseResignationPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const load = useCallback(() => resignationApiService.me.formInfo(), []);
  const { data: info, loading, error, reload } = useLoader(load, "Could not load the resignation form.");

  const [lastDayInput, setLastDay] = useState(null);
  const [reason, setReason] = useState("");
  const [comments, setComments] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Suggested: submission date + the default notice period; the employee can change it.
  const lastDay = lastDayInput ?? (info ? addDays(info.submission_date, info.default_notice_days || 0) : "");
  const errors = {
    lastDay: !lastDay ? "Choose your proposed last working day" : info && lastDay < info.submission_date ? "The last working day cannot be before today" : "",
    reason: !reason.trim() && "Tell us why you are resigning",
  };

  const submit = async () => {
    setTried(true);
    setSubmitError("");
    if (errors.lastDay || errors.reason) return;
    const ok = await confirm({
      title: "Submit your resignation?",
      message: `Your resignation with a proposed last working day of ${formatDate(lastDay)} will be sent for approval. You can withdraw it while it is still pending.`,
      confirmLabel: "Submit resignation",
    });
    if (!ok) return;
    setSaving(true);
    try {
      const created = await resignationApiService.me.create({
        proposed_last_working_day: lastDay,
        reason: reason.trim(),
        comments: comments.trim() || null,
      });
      toast.success("Your resignation has been submitted.");
      navigate(`/portal/resignation/${created.id}`);
    } catch (err) {
      setSubmitError(err.message || "Could not submit your resignation.");
      setSaving(false);
    }
  };

  const emp = info?.employee;
  const blocked = Boolean(info?.open_resignation_id);

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Resignation", to: "/portal/resignation" }, { label: "Raise resignation" }]}
        subtitle="Your details are filled in from your employee record. Fill in your last working day and the reason."
      />
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && <Card><Skeleton lines={8} /></Card>}
      {blocked && (
        <Alert tone="warning" title="You already have an open resignation"
          action={<Button size="sm" to={`/portal/resignation/${info.open_resignation_id}`}>View request</Button>}>
          You can raise a new resignation only after the current one is rejected, withdrawn or completed.
        </Alert>
      )}
      {info && !blocked && (
        <>
          <Card title="Employee details" subtitle="Read-only">
            <FormGrid columns={3}>
              <Readonly label="Employee name" value={emp.name} />
              <Readonly label="Employee ID" value={emp.code} />
              <Readonly label="Department" value={emp.department} />
              <Readonly label="Designation" value={emp.designation} />
              <Readonly label="Reporting manager" value={emp.reporting_manager_name} />
              <Readonly label="Date of joining" value={formatDate(emp.date_of_joining)} />
              <Readonly label="Submission date" value={formatDate(info.submission_date)} />
            </FormGrid>
          </Card>
          <Card title="Resignation details"
            subtitle={info.manager_approval_required
              ? "Your reporting manager reviews first, then HR gives the final approval."
              : "HR reviews and approves your resignation."}>
            <FormGrid>
              {submitError && <FullRow><Alert tone="danger">{submitError}</Alert></FullRow>}
              <FormField label="Proposed last working day" required error={tried ? errors.lastDay : undefined}
                help={`HR confirms the final date. The default notice period is ${info.default_notice_days} days.`}>
                <DateInput value={lastDay} min={info.submission_date} onChange={(e) => setLastDay(e.target.value)} />
              </FormField>
              <FullRow>
                <FormField label="Reason for resignation" required error={tried ? errors.reason : undefined}>
                  <Textarea rows={4} maxLength={4000} value={reason} onChange={(e) => setReason(e.target.value)} />
                </FormField>
              </FullRow>
              <FullRow>
                <FormField label="Additional comments" optional>
                  <Textarea rows={3} maxLength={4000} value={comments} onChange={(e) => setComments(e.target.value)} />
                </FormField>
              </FullRow>
            </FormGrid>
          </Card>
          <div className={styles.actions}>
            <Button variant="primary" iconLeft={Send} loading={saving} onClick={submit}>Submit resignation</Button>
            <Button to="/portal/resignation" disabled={saving}>Cancel</Button>
          </div>
        </>
      )}
      {confirmDialog}
    </Page>
  );
};

export default RaiseResignationPage;
