import React, { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import { CircleCheck, CircleX, RotateCw } from "lucide-react";
import styles from "../../BankChange/BankChange.module.css";
import { Alert, Badge, Button, Card, KeyValue, Page, PageHeader, Skeleton, useToast } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import RemarksModal from "../../Resignation/RemarksModal";
import { BankDetails, BankStatusPill, ViewDocumentButton } from "../../BankChange/BankChangeShared";
import { bankChangeApiService, formatDateTime } from "../../../services/bankChangeApiService";
import { emailApiService } from "../../../services/emailApiService";

const EMAIL_TONES = { SENT: "success", QUEUED: "warning", FAILED: "danger" };
const EMAIL_LABELS = { BANK_CHANGE_APPROVED: "Approval email", BANK_CHANGE_REJECTED: "Rejection email" };

const EmailStatus = ({ emails, onChanged }) => {
  const toast = useToast();
  const [busy, setBusy] = useState(0);
  if (!emails?.length) return null;

  const retry = async (id) => {
    setBusy(id);
    try {
      await emailApiService.retryMessage(id);
      toast.success("The email was queued to be sent again.");
      onChanged();
    } catch (err) {
      toast.error(err.message || "Could not retry the email.");
    } finally {
      setBusy(0);
    }
  };

  return (
    <Card title="Email to employee" subtitle="Sent to the employee's registered email address">
      <div className={styles.body}>
        {emails.map((m) => (
          <div key={m.id} className={styles.emailRow}>
            <span className={styles.name}>{EMAIL_LABELS[m.category] || "Email"}</span>
            <Badge tone={EMAIL_TONES[m.status] || "neutral"} dot>{m.status === "QUEUED" ? "Queued" : m.status === "SENT" ? "Sent" : "Failed"}</Badge>
            <span className={styles.muted}>
              {m.sent_at ? formatDateTime(m.sent_at) : `${m.attempts} attempt${m.attempts === 1 ? "" : "s"}`}
              {m.last_error ? ` · ${m.last_error}` : ""}
            </span>
            {m.status === "FAILED" && (
              <Button size="sm" iconLeft={RotateCw} loading={busy === m.id} onClick={() => retry(m.id)}>Retry</Button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
};

const BankChangeRequestPage = () => {
  const { id } = useParams();
  const toast = useToast();
  const [deciding, setDeciding] = useState(null);

  const load = useCallback(() => bankChangeApiService.hr.get(id), [id]);
  const { data: r, loading, error, reload, setData } = useLoader(load, "Could not load this request.");
  const loadDocument = useCallback(() => bankChangeApiService.hr.document(id), [id]);

  const decide = async (remarks) => {
    const approving = deciding === "approve";
    const updated = approving
      ? await bankChangeApiService.hr.approve(r.id, remarks)
      : await bankChangeApiService.hr.reject(r.id, remarks);
    setDeciding(null);
    setData(updated);
    toast.success(approving
      ? `Approved. ${r.employee.name}'s bank details are updated and the employee is notified.`
      : `Rejected. ${r.employee.name}'s bank details are unchanged and the employee is notified.`);
  };

  const emp = r?.employee;
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Bank change requests", to: "/app/bank-change/all" }, { label: r ? r.request_no : "Request" }]}
        subtitle={emp ? `${emp.name} (${emp.code})${emp.department ? ` · ${emp.department}` : ""}` : undefined}
        actions={r && (
          <>
            <BankStatusPill status={r.status} label={r.status_label} />
            {r.can_decide && (
              <>
                <Button variant="danger" iconLeft={CircleX} onClick={() => setDeciding("reject")}>Reject</Button>
                <Button variant="primary" iconLeft={CircleCheck} onClick={() => setDeciding("approve")}>Approve</Button>
              </>
            )}
          </>
        )}
      />
      {error && <Alert tone="danger" title="Could not load the request" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && !r && <Card><Skeleton lines={8} /></Card>}
      {r && (
        <div className={styles.body}>
          {r.status === "PENDING_HR" && !r.can_decide && (
            <Alert tone="info">This is your own request, so another HR user has to review it.</Alert>
          )}
          {r.status !== "PENDING_HR" && (
            <Alert tone={r.status === "APPROVED" ? "success" : "danger"}
              title={`${r.status === "APPROVED" ? "Approved" : "Rejected"}${r.reviewed_by_name ? ` by ${r.reviewed_by_name}` : ""}${r.reviewed_at ? ` on ${formatDateTime(r.reviewed_at)}` : ""}`}>
              {r.status === "APPROVED"
                ? "The employee's bank details were updated with the new details."
                : "The employee's bank details were not changed."}
              {r.hr_remarks ? ` Remarks: ${r.hr_remarks}` : ""}
            </Alert>
          )}
          <Card title="Employee">
            <KeyValue columns={3} items={[
              { label: "Name", value: emp.name },
              { label: "Employee ID", value: emp.code },
              { label: "Department", value: emp.department },
              { label: "Designation", value: emp.designation },
              { label: "Date of joining", value: emp.date_of_joining },
              { label: "Mobile", value: emp.mobile_number },
              { label: "Personal email", value: emp.personal_email },
              { label: "Work email", value: emp.work_email },
            ]} />
          </Card>
          <div className={styles.twoCol}>
            <Card title={r.status === "PENDING_HR" ? "Existing bank details" : "Previous bank details"}
              subtitle="Account number is masked">
              {r.existing_bank ? <BankDetails bank={r.existing_bank} columns={1} /> : <p className={styles.remarks}>No bank account was on file.</p>}
            </Card>
            <Card title="Requested bank details" subtitle="Account number is masked">
              <BankDetails bank={r.new_bank} columns={1} />
            </Card>
          </div>
          <Card title="Request" actions={<ViewDocumentButton document={r.document} load={loadDocument} />}>
            <KeyValue columns={3} items={[
              { label: "Request ID", value: r.request_no },
              { label: "Submitted", value: formatDateTime(r.submitted_at) },
              { label: "Document", value: `${r.document.document_type_label} (${r.document.file_name})` },
              { label: "Employee remarks", value: r.employee_remarks, span: 3 },
            ]} />
          </Card>
          <EmailStatus emails={r.emails} onChanged={reload} />
        </div>
      )}
      {deciding && (
        <RemarksModal
          title={deciding === "approve" ? "Approve this bank change?" : "Reject this bank change?"}
          subtitle={`${emp.name} (${emp.code}) · ${r.request_no}`}
          intro={deciding === "approve"
            ? "The employee's bank details are replaced with the requested details straight away, and the employee is notified by email and in the app."
            : "The employee's bank details stay unchanged. The reason is shown to the employee and sent by email."}
          label={deciding === "approve" ? "HR remarks" : "Reason for rejection"} required={deciding === "reject"}
          confirmLabel={deciding === "approve" ? "Approve and update" : "Reject request"} danger={deciding === "reject"}
          onConfirm={decide} onClose={() => setDeciding(null)}
        />
      )}
    </Page>
  );
};

export default BankChangeRequestPage;
