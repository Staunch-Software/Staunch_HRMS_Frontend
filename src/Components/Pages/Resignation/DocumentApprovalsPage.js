// Document Approval & Publishing: letters waiting for HR's final approval (and the others in progress).
import React, { useCallback, useMemo, useState } from "react";
import { Check, Eye, FileText, X } from "lucide-react";
import { Alert, Button, Card, DataTable, SegmentedControl, Toolbar, formatDate, useToast } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import { DocStatusPill } from "../../Resignation/ResignationPills";
import RemarksModal from "../../Resignation/RemarksModal";
import PdfPreviewModal from "../../Resignation/PdfPreviewModal";
import { detailPath, EmployeeCell, useDetails } from "./resignationShared";
import { currentDocuments, resignationApiService } from "../../../services/resignationApiService";

const DocumentApprovalsPage = () => {
  const toast = useToast();
  const [filter, setFilter] = useState("hr");
  const [preview, setPreview] = useState(null);
  const [decision, setDecision] = useState(null);

  const load = useCallback(() => resignationApiService.hr.list("documents"), []);
  const { data, loading, error, reload } = useLoader(load, "Could not load the letters.");
  const requests = useMemo(() => data || [], [data]);
  const { details, loading: detailsLoading, setDetail } = useDetails(requests);

  const items = useMemo(
    () => Object.values(details).filter(Boolean).flatMap((r) =>
      Object.values(currentDocuments(r.documents)).filter((d) => d.status !== "PUBLISHED").map((doc) => ({ key: `${r.id}-${doc.id}`, r, doc }))),
    [details]
  );
  const awaiting = items.filter((i) => i.doc.status === "PENDING_HR");
  const rows = filter === "hr" ? awaiting : items;

  const decide = async (remarks) => {
    const { r, doc, publish } = decision;
    const api = resignationApiService.hr;
    const updated = publish ? await api.publishDocument(r.id, doc.id, remarks) : await api.rejectDocument(r.id, doc.id, remarks);
    setDecision(null);
    setDetail(updated);
    toast.success(publish ? `${doc.label} approved and published for ${r.employee.name}.` : `${doc.label} returned for correction.`);
  };

  const startDecision = (item, publish) => {
    setPreview(null);
    setDecision({ ...item, publish });
  };
  const canPublish = (item) => item.doc.status === "PENDING_HR" && item.r.actions?.can_publish_documents;

  const columns = [
    { key: "employee", header: "Employee", minWidth: 190, render: (i) => <EmployeeCell row={i.r} /> },
    { key: "letter", header: "Letter", minWidth: 170, render: (i) => `${i.doc.label} (v${i.doc.version})` },
    { key: "ref", header: "Reference", render: (i) => i.doc.reference_no },
    { key: "status", header: "Status", minWidth: 190, render: (i) => <DocStatusPill status={i.doc.status} label={i.doc.status_label} /> },
    { key: "manager", header: "Manager decision", minWidth: 180,
      render: (i) => i.doc.manager_action_at ? `${formatDate(i.doc.manager_action_at)}${i.doc.manager_remarks ? ` · “${i.doc.manager_remarks}”` : ""}` : i.r.manager.status === "SKIPPED" ? "Not applicable" : "-" },
  ];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title="Document approval & publishing"
        subtitle="Approve and publish letters after the reporting manager's approval, or return them for correction.">
        <Toolbar inset>
          <SegmentedControl size="sm" ariaLabel="Letters" value={filter} onChange={setFilter} options={[
            { value: "hr", label: `Awaiting HR approval (${awaiting.length})` },
            { value: "all", label: `All in progress (${items.length})` },
          ]} />
        </Toolbar>
        <DataTable columns={columns} rows={rows} rowKey="key" loading={loading || (detailsLoading && !items.length)} pagination
          caption="Letters in approval"
          emptyState={{ icon: FileText, title: filter === "hr" ? "No letters waiting for you" : "No letters in progress",
            text: "Letters appear here once HR sends them for approval." }}
          rowActions={(i) => (
            <>
              <Button size="sm" variant="ghost" iconLeft={Eye}
                onClick={() => setPreview({ ...i, load: () => resignationApiService.hr.documentPdf(i.r.id, i.doc.id) })}>Preview</Button>
              {canPublish(i) ? (
                <>
                  <Button size="sm" variant="primary" iconLeft={Check} onClick={() => startDecision(i, true)}>Approve & publish</Button>
                  <Button size="sm" variant="danger" iconLeft={X} onClick={() => startDecision(i, false)}>Reject</Button>
                </>
              ) : (
                <Button size="sm" variant="ghost" to={detailPath(i.r.id, "documents")}>Open</Button>
              )}
            </>
          )} />
      </Card>
      {preview && (
        <PdfPreviewModal title={preview.doc.label} subtitle={`${preview.r.employee.name} · ${preview.doc.reference_no}`}
          load={preview.load} onClose={() => setPreview(null)}
          actions={canPublish(preview) && (
            <>
              <Button variant="danger" iconLeft={X} onClick={() => startDecision(preview, false)}>Reject</Button>
              <Button variant="primary" iconLeft={Check} onClick={() => startDecision(preview, true)}>Approve & publish</Button>
            </>
          )} />
      )}
      {decision && (
        <RemarksModal
          title={decision.publish ? `Approve and publish ${decision.doc.label}?` : `Return ${decision.doc.label} for correction?`}
          subtitle={`${decision.r.employee.name} (${decision.r.employee.code})`}
          intro={decision.publish
            ? "The letter is published and the employee can download it from the Employee Portal."
            : "The letter goes back to HR to be corrected and sent for approval again."}
          required={!decision.publish} danger={!decision.publish}
          label={decision.publish ? "Remarks" : "Reason for returning"}
          confirmLabel={decision.publish ? "Approve & publish" : "Return for correction"}
          onConfirm={decide} onClose={() => setDecision(null)} />
      )}
    </>
  );
};

export default DocumentApprovalsPage;
