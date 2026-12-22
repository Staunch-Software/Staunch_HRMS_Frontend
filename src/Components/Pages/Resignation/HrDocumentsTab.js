import React, { useState } from "react";
import { Check, Eye, FilePlus2, Mail, Pencil, Send, X } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, Card, Modal, formatDate, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { DocStatusPill } from "../../Resignation/ResignationPills";
import RemarksModal from "../../Resignation/RemarksModal";
import PdfPreviewModal from "../../Resignation/PdfPreviewModal";
import LetterEditor from "./LetterEditor";
import { DOC_EDITABLE, DOC_TYPES, currentDocuments, formatDateTime, resignationApiService } from "../../../services/resignationApiService";

const History = ({ doc }) => (
  <>
    {doc.manager_remarks && <span className={styles.muted}>Manager remarks: &ldquo;{doc.manager_remarks}&rdquo;</span>}
    {doc.hr_remarks && <span className={styles.muted}>HR remarks: &ldquo;{doc.hr_remarks}&rdquo;</span>}
    {(doc.approvals || []).map((a) => (
      <span key={a.id} className={styles.muted}>
        {a.stage} · {a.action.replace(/_/g, " ").toLowerCase()} · {a.actor_name || "-"} · {formatDateTime(a.created_at)}
        {a.remarks ? ` · “${a.remarks}”` : ""}
      </span>
    ))}
  </>
);

const EMAIL_TEXT = {
  QUEUED: "Email to the employee is queued",
  SENT: "Emailed to the employee",
  FAILED: "Email to the employee failed",
  NOT_SENT: "Not emailed yet",
};

const HrDocumentsTab = ({ resignation: r, onUpdated }) => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [editor, setEditor] = useState(null);
  const [preview, setPreview] = useState(null);
  const [decision, setDecision] = useState(null);
  const [sending, setSending] = useState(false);
  const [emailing, setEmailing] = useState(null);
  const [error, setError] = useState("");

  const sendEmail = async (doc) => {
    setEmailing(doc.id);
    setError("");
    try {
      onUpdated(await resignationApiService.hr.sendDocumentEmail(r.id, doc.id));
      toast.success(`${doc.label} email queued.`);
    } catch (err) {
      setError(err.message || "Could not send the email.");
    } finally {
      setEmailing(null);
    }
  };

  const current = currentDocuments(r.documents);
  const older = r.documents.filter((d) => d.status === "SUPERSEDED");
  const canPublish = (doc) => doc.status === "PENDING_HR" && r.actions?.can_publish_documents;

  const previewDoc = (doc) => setPreview({ title: doc.label, doc, load: () => resignationApiService.hr.documentPdf(r.id, doc.id) });
  const startDecision = (doc, publish) => {
    setPreview(null);
    setDecision({ doc, publish });
  };

  const send = async () => {
    const ok = await confirm({
      title: "Send letters for approval?",
      message: r.manager.status === "SKIPPED"
        ? "The letters go to HR for final approval and publishing."
        : "The letters go to the reporting manager, then to HR for final approval. They cannot be edited while waiting.",
      confirmLabel: "Send for approval",
    });
    if (!ok) return;
    setSending(true);
    setError("");
    try {
      onUpdated(await resignationApiService.hr.sendForApproval(r.id));
      toast.success("The letters were sent for approval.");
    } catch (err) {
      setError(err.message || "Could not send the letters for approval.");
    } finally {
      setSending(false);
    }
  };

  const decide = async (remarks) => {
    const { doc, publish } = decision;
    const api = resignationApiService.hr;
    const updated = publish ? await api.publishDocument(r.id, doc.id, remarks) : await api.rejectDocument(r.id, doc.id, remarks);
    setDecision(null);
    toast.success(publish ? `${doc.label} approved and published.` : `${doc.label} returned for correction.`);
    onUpdated(updated);
  };

  return (
    <div className={styles.body}>
      {error && <Alert tone="danger" onClose={() => setError("")}>{error}</Alert>}
      {r.status === "HR_APPROVED" && !r.actions?.can_generate_documents && Object.keys(current).length < DOC_TYPES.length && (
        <Alert tone="info" title="Letters cannot be generated yet">
          Confirm the last working day and complete or waive every exit checklist item first.
        </Alert>
      )}
      {r.actions?.can_send_documents && (
        <Alert tone="info" title="Letters are ready to send"
          action={<Button size="sm" variant="primary" iconLeft={Send} loading={sending} onClick={send}>Send for approval</Button>}>
          Both letters are sent together for approval.
        </Alert>
      )}
      {DOC_TYPES.map((type) => {
        const doc = current[type.value];
        const editable = !doc || DOC_EDITABLE.includes(doc.status);
        return (
          <Card key={type.value} title={type.label} actions={doc && <DocStatusPill status={doc.status} label={doc.status_label} />}>
            {!doc ? (
              <div className={styles.doc}>
                <div className={styles.docMain}>
                  <span className={styles.muted}>Not generated yet.</span>
                </div>
                {r.actions?.can_generate_documents && (
                  <Button variant="primary" iconLeft={FilePlus2} onClick={() => setEditor(type.value)}>Generate</Button>
                )}
              </div>
            ) : (
              <div className={styles.doc}>
                <div className={styles.docMain}>
                  <span className={styles.docTitle}>Version {doc.version}<span className={styles.muted}>Reference {doc.reference_no}</span></span>
                  <span className={styles.muted}>
                    Generated {formatDateTime(doc.generated_at)}{doc.sent_at ? ` · Sent ${formatDateTime(doc.sent_at)}` : ""}
                    {doc.published_at ? ` · Published ${formatDate(doc.published_at)}` : ""}
                  </span>
                  <History doc={doc} />
                  {doc.email_status && (
                    <span className={styles.muted}>
                      {EMAIL_TEXT[doc.email_status]}{doc.email_to ? ` (${doc.email_to})` : ""}
                      {doc.email_error ? ` · ${doc.email_error}` : ""}
                    </span>
                  )}
                </div>
                <div className={styles.actions}>
                  <Button size="sm" iconLeft={Eye} onClick={() => previewDoc(doc)}>Preview</Button>
                  {doc.can_send_email && (
                    <Button size="sm" iconLeft={Mail} loading={emailing === doc.id} onClick={() => sendEmail(doc)}>
                      {doc.email_status === "FAILED" ? "Retry email" : "Send email"}
                    </Button>
                  )}
                  {editable && r.status === "HR_APPROVED" && (
                    <Button size="sm" iconLeft={Pencil} onClick={() => setEditor(type.value)}>Edit</Button>
                  )}
                  {canPublish(doc) && (
                    <>
                      <Button size="sm" variant="primary" iconLeft={Check} onClick={() => startDecision(doc, true)}>Approve & publish</Button>
                      <Button size="sm" variant="danger" iconLeft={X} onClick={() => startDecision(doc, false)}>Reject</Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
      {older.length > 0 && (
        <Card title="Earlier versions" subtitle="Replaced after a correction">
          <div className={styles.docs}>
            {older.map((doc) => (
              <div key={doc.id} className={styles.doc}>
                <div className={styles.docMain}>
                  <span className={styles.docTitle}>{doc.label} v{doc.version}</span>
                  <History doc={doc} />
                </div>
                <Button size="sm" iconLeft={Eye} onClick={() => previewDoc(doc)}>Preview</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {editor && (
        <Modal open size="lg" title={`${DOC_TYPES.find((t) => t.value === editor).label}`} subtitle={`${r.employee.name} (${r.employee.code})`}
          onClose={() => setEditor(null)}>
          <LetterEditor resignation={r} docType={editor}
            key={`${editor}-${current[editor]?.id || "new"}-${current[editor]?.version}`}
            onSaved={(updated) => { setEditor(null); onUpdated(updated); }} />
        </Modal>
      )}
      {preview && (
        <PdfPreviewModal title={preview.title} subtitle={`${r.employee.name} · ${preview.doc.reference_no} · v${preview.doc.version}`}
          load={preview.load} onClose={() => setPreview(null)}
          actions={canPublish(preview.doc) && (
            <>
              <Button variant="danger" iconLeft={X} onClick={() => startDecision(preview.doc, false)}>Reject</Button>
              <Button variant="primary" iconLeft={Check} onClick={() => startDecision(preview.doc, true)}>Approve & publish</Button>
            </>
          )} />
      )}
      {decision && (
        <RemarksModal
          title={decision.publish ? `Approve and publish ${decision.doc.label}?` : `Return ${decision.doc.label} for correction?`}
          subtitle={`${r.employee.name} (${r.employee.code})`}
          intro={decision.publish
            ? "The letter is published and the employee can download it from the Employee Portal. It is also emailed to the employee as a PDF attachment."
            : "The letter goes back to HR to be corrected and sent for approval again."}
          required={!decision.publish} danger={!decision.publish}
          label={decision.publish ? "Remarks" : "Reason for returning"}
          confirmLabel={decision.publish ? "Approve & publish" : "Return for correction"}
          onConfirm={decide} onClose={() => setDecision(null)} />
      )}
      {confirmDialog}
    </div>
  );
};

export default HrDocumentsTab;
