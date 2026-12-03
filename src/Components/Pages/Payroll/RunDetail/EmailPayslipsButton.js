// "Email payslips" for a released run: confirms how many employees get an
// email (password-protected PDF attached) and who has no email address.
import React, { useCallback, useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { Alert, Button, Modal, useToast } from "../../../../ui";
import { emailApiService } from "../../../../services/emailApiService";
import styles from "../PayrollRunDetailPage.module.css";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const EmailPayslipsButton = ({ runId }) => {
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setSummary(await emailApiService.payslipEmailSummary(runId));
    } catch {
      setSummary(null);
    }
  }, [runId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!summary?.released || !summary.total) return null;

  const send = async () => {
    setSending(true);
    try {
      const result = await emailApiService.emailPayslips(runId);
      const extra = result.skipped ? ` ${plural(result.skipped, "email")} already waiting to be sent.` : "";
      toast.success(`${plural(result.queued, "payslip email")} queued; they go out over the next few minutes.${extra}`);
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || "Could not queue the payslip emails.", "Not sent");
    } finally {
      setSending(false);
    }
  };

  const missing = summary.without_email || [];
  return (
    <>
      <Button size="sm" iconLeft={Mail} onClick={() => { load(); setOpen(true); }}>Email payslips</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Email payslips"
        subtitle="Each employee gets their payslip PDF, protected with the Payslip Settings password"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" iconLeft={Mail} loading={sending}
              disabled={!summary.email_enabled || summary.with_email === 0} onClick={send}>
              Email {plural(summary.with_email, "employee")}
            </Button>
          </>
        }
      >
        <div className={styles.emailSummary}>
          {!summary.email_enabled && (
            <Alert tone="warning" title="Email is switched off">Turn it on in Settings &gt; Notifications &gt; Email first.</Alert>
          )}
          <p>
            {plural(summary.with_email, "employee")} of {summary.total} will be emailed.
            {summary.sent > 0 && ` ${plural(summary.sent, "payslip email")} from this run already went out; they will be sent again.`}
            {summary.queued > 0 && ` ${summary.queued} still waiting in the outbox will not be duplicated.`}
          </p>
          {missing.length > 0 && (
            <Alert tone="warning" title={`${plural(missing.length, "employee")} without an email address`}>
              {missing.slice(0, 8).map((p) => `${p.employee_name || p.employee_code} (${p.employee_code})`).join(", ")}
              {missing.length > 8 && ` and ${missing.length - 8} more`}. Add a work or personal email on their profile.
            </Alert>
          )}
        </div>
      </Modal>
    </>
  );
};

export default EmailPayslipsButton;
