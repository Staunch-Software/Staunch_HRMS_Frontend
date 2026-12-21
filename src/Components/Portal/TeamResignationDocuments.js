// Manager review of the relieving / experience letters of a direct report.
import React, { useState } from "react";
import { Check, Eye, FileText, X } from "lucide-react";
import styles from "../Resignation/Resignation.module.css";
import { Button, Card, EmptyState, formatDate, useToast } from "../../ui";
import { DocStatusPill } from "../Resignation/ResignationPills";
import RemarksModal from "../Resignation/RemarksModal";
import PdfPreviewModal from "../Resignation/PdfPreviewModal";
import { formatDateTime, resignationApiService } from "../../services/resignationApiService";

const TeamResignationDocuments = ({ resignation: r, onUpdated }) => {
  const toast = useToast();
  const [preview, setPreview] = useState(null);
  const [decision, setDecision] = useState(null);

  const docs = (r.documents || []).filter((d) => d.status !== "SUPERSEDED");
  const canReview = (doc) => doc.status === "PENDING_MANAGER" && r.actions?.can_review_documents;

  const openPreview = (doc) =>
    setPreview({ doc, load: () => resignationApiService.team.documentPdf(r.id, doc.id) });
  const startDecision = (doc, approve) => {
    setPreview(null);
    setDecision({ doc, approve });
  };

  const decide = async (remarks) => {
    const { doc, approve } = decision;
    const api = resignationApiService.team;
    const updated = approve ? await api.approveDocument(r.id, doc.id, remarks) : await api.rejectDocument(r.id, doc.id, remarks);
    setDecision(null);
    toast.success(approve ? `${doc.label} approved. It now goes to HR.` : `${doc.label} rejected and returned to HR.`);
    onUpdated(updated);
  };

  return (
    <Card title="Relieving & experience letters" subtitle="Letters prepared by HR for your approval">
      {!docs.length ? (
        <EmptyState compact icon={FileText} title="No letters to review"
          text="HR prepares the letters near the last working day. They appear here once sent for your approval." />
      ) : (
        <div className={styles.docs}>
          {docs.map((doc) => (
            <div key={doc.id} className={styles.doc}>
              <div className={styles.docMain}>
                <span className={styles.docTitle}>
                  <FileText size={18} aria-hidden="true" />{doc.label} <span className={styles.muted}>v{doc.version}</span>
                  <DocStatusPill status={doc.status} label={doc.status_label} size="sm" />
                </span>
                <span className={styles.muted}>
                  Reference {doc.reference_no}{doc.sent_at ? ` · Sent ${formatDate(doc.sent_at)}` : ""}
                </span>
                {doc.manager_remarks && <span className={styles.muted}>Your remarks: &ldquo;{doc.manager_remarks}&rdquo;</span>}
                {doc.hr_remarks && <span className={styles.muted}>HR remarks: &ldquo;{doc.hr_remarks}&rdquo;</span>}
                {(doc.approvals || []).map((a) => (
                  <span key={a.id} className={styles.muted}>
                    {a.stage} · {a.action.replace(/_/g, " ").toLowerCase()} · {a.actor_name || "-"} · {formatDateTime(a.created_at)}
                    {a.remarks ? ` · “${a.remarks}”` : ""}
                  </span>
                ))}
              </div>
              <div className={styles.actions}>
                <Button size="sm" iconLeft={Eye} onClick={() => openPreview(doc)}>Preview</Button>
                {canReview(doc) && (
                  <>
                    <Button size="sm" variant="primary" iconLeft={Check} onClick={() => startDecision(doc, true)}>Approve</Button>
                    <Button size="sm" variant="danger" iconLeft={X} onClick={() => startDecision(doc, false)}>Reject</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {preview && (
        <PdfPreviewModal title={preview.doc.label} subtitle={`${r.employee.name} · ${preview.doc.reference_no}`}
          load={preview.load} onClose={() => setPreview(null)}
          actions={canReview(preview.doc) && (
            <>
              <Button variant="danger" iconLeft={X} onClick={() => startDecision(preview.doc, false)}>Reject</Button>
              <Button variant="primary" iconLeft={Check} onClick={() => startDecision(preview.doc, true)}>Approve</Button>
            </>
          )} />
      )}
      {decision && (
        <RemarksModal
          title={`${decision.approve ? "Approve" : "Reject"} ${decision.doc.label}?`}
          subtitle={`${r.employee.name} (${r.employee.code})`}
          intro={decision.approve
            ? "After your approval the letter goes to HR for final approval and publishing."
            : "The letter is returned to HR for correction. Tell HR what must change."}
          required={!decision.approve} danger={!decision.approve}
          label={decision.approve ? "Remarks" : "Reason for rejection"}
          confirmLabel={decision.approve ? "Approve letter" : "Reject letter"}
          onConfirm={decide} onClose={() => setDecision(null)} />
      )}
    </Card>
  );
};

export default TeamResignationDocuments;
