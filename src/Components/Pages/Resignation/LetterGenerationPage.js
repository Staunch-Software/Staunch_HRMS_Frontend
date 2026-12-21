// Relieving / Experience Letter Generation: choose an approved exit, edit the permitted fields,
// preview, save and send the letters for approval.
import React, { useCallback, useMemo, useState } from "react";
import { Send } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, Card, FormField, KeyValue, Select, Skeleton, formatDate, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import useLoader from "../../Resignation/useLoader";
import { DocStatusPill } from "../../Resignation/ResignationPills";
import LetterEditor from "./LetterEditor";
import { detailPath } from "./resignationShared";
import { DOC_TYPES, currentDocuments, docTypeLabel, resignationApiService } from "../../../services/resignationApiService";

const LetterGenerationPage = ({ docType }) => {
  const label = docTypeLabel(docType);
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [selected, setSelected] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const loadList = useCallback(() => resignationApiService.hr.list("approved"), []);
  const list = useLoader(loadList, "Could not load the approved resignations.");
  const options = useMemo(
    () => (list.data || []).filter((r) => r.status === "HR_APPROVED")
      .map((r) => ({ value: r.id, label: `${r.employee.name} (${r.employee.code}) · ${r.request_no}` })),
    [list.data]
  );

  const loadDetail = useCallback(() => (selected ? resignationApiService.hr.get(selected) : Promise.resolve(null)), [selected]);
  const detail = useLoader(loadDetail, "Could not load the resignation.");
  const r = selected ? detail.data : null;
  const docs = r ? currentDocuments(r.documents) : {};

  const send = async () => {
    const ok = await confirm({
      title: "Send letters for approval?",
      message: r.manager.status === "SKIPPED"
        ? "Both letters go to HR for final approval and publishing. They can no longer be edited until they are returned."
        : "Both letters go to the reporting manager for approval, then to HR for final approval. They can no longer be edited until they are returned.",
      confirmLabel: "Send for approval",
    });
    if (!ok) return;
    setSending(true);
    setSendError("");
    try {
      detail.setData(await resignationApiService.hr.sendForApproval(r.id));
      toast.success("The letters were sent for approval.");
    } catch (err) {
      setSendError(err.message || "Could not send the letters for approval.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {list.error && <Alert tone="danger" action={<Button size="sm" onClick={list.reload}>Retry</Button>}>{list.error}</Alert>}
      <Card title={`${label} generation`} subtitle="Choose an employee whose resignation has been approved by HR.">
        <FormField label="Employee">
          <Select options={options} value={selected} onChange={(v) => setSelected(v)} isLoading={list.loading} isClearable
            placeholder="Search by name, employee ID or request no." noOptionsMessage={() => "No approved resignations in exit"} />
        </FormField>
      </Card>

      {selected && detail.loading && !r && <Card><Skeleton lines={6} /></Card>}
      {selected && detail.error && <Alert tone="danger" action={<Button size="sm" onClick={detail.reload}>Retry</Button>}>{detail.error}</Alert>}
      {r && (
        <>
          <Card title={r.employee.name} subtitle={`${r.employee.code} · ${r.request_no}`}
            actions={<Button size="sm" variant="ghost" to={detailPath(r.id, "documents")}>Open request</Button>}>
            <KeyValue columns={3} items={[
              { label: "Department", value: r.employee.department },
              { label: "Designation", value: r.employee.designation },
              { label: "Date of joining", value: formatDate(r.employee.date_of_joining) },
              { label: "Confirmed last working day", value: formatDate(r.confirmed_last_working_day) },
              ...DOC_TYPES.map((t) => ({
                label: t.label,
                value: docs[t.value] ? <DocStatusPill status={docs[t.value].status} label={docs[t.value].status_label} size="sm" /> : "Not generated",
              })),
            ]} />
          </Card>
          <Card title={label} subtitle="Employee and employment details always come from the HR records.">
            <LetterEditor key={`${docType}-${docs[docType]?.id || "new"}-${docs[docType]?.version}-${docs[docType]?.status}`}
              resignation={r} docType={docType} onSaved={detail.setData} />
          </Card>
          {(r.actions?.can_send_documents || sendError) && (
            <Card title="Send for approval" subtitle="Both letters are sent together, so generate the other letter first if it is missing.">
              <div className={styles.body}>
                {sendError && <Alert tone="danger">{sendError}</Alert>}
                <div className={styles.actions}>
                  <Button variant="primary" iconLeft={Send} loading={sending} disabled={!r.actions?.can_send_documents} onClick={send}>
                    Send letters for approval
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
      {confirmDialog}
    </>
  );
};

export default LetterGenerationPage;
