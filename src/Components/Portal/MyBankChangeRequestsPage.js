import React, { useCallback, useState } from "react";
import { Landmark, Plus } from "lucide-react";
import styles from "../BankChange/BankChange.module.css";
import { Alert, Button, Card, DataTable, KeyValue, Modal, PageHeader, Page, Skeleton, formatDate } from "../../ui";
import useLoader from "../Resignation/useLoader";
import { BankDetails, BankStatusPill, ViewDocumentButton } from "../BankChange/BankChangeShared";
import { bankChangeApiService, formatDateTime } from "../../services/bankChangeApiService";

const COLUMNS = [
  { key: "request_no", header: "Request ID", sortable: true },
  { key: "submitted_at", header: "Submitted date", sortable: true, render: (r) => formatDate(r.submitted_at) },
  { key: "bank_name", header: "Bank name", sortable: true },
  { key: "account_number_masked", header: "Account number", render: (r) => <span className={styles.mono}>{r.account_number_masked}</span> },
  { key: "ifsc_code", header: "IFSC code" },
  { key: "status", header: "Status", minWidth: 140, render: (r) => <BankStatusPill status={r.status} label={r.status_label} /> },
  { key: "hr_remarks", header: "HR remarks", minWidth: 200, render: (r) => r.hr_remarks || "-" },
  { key: "reviewed_at", header: "Reviewed date", sortable: true, render: (r) => (r.reviewed_at ? formatDate(r.reviewed_at) : "-") },
];

const RequestModal = ({ id, onClose }) => {
  const load = useCallback(() => bankChangeApiService.me.get(id), [id]);
  const { data: r, loading, error } = useLoader(load, "Could not load this request.");
  const loadDocument = useCallback(() => bankChangeApiService.me.document(id), [id]);
  return (
    <Modal open size="lg" title={r ? `Bank change request ${r.request_no}` : "Bank change request"} onClose={onClose}
      footer={<Button onClick={onClose}>Close</Button>}>
      {loading && <Skeleton lines={6} />}
      {error && <Alert tone="danger">{error}</Alert>}
      {r && (
        <div className={styles.body}>
          <KeyValue columns={2} items={[
            { label: "Status", value: <BankStatusPill status={r.status} label={r.status_label} /> },
            { label: "Submitted", value: formatDateTime(r.submitted_at) },
            { label: "Reviewed", value: r.reviewed_at ? formatDateTime(r.reviewed_at) : "" },
            { label: "Document", value: r.document.document_type_label },
          ]} />
          <div className={styles.twoCol}>
            <Card title="Requested bank details" padding="sm"><BankDetails bank={r.new_bank} columns={1} /></Card>
            {r.existing_bank && <Card title="Previous bank details" padding="sm"><BankDetails bank={r.existing_bank} columns={1} /></Card>}
          </div>
          {r.employee_remarks && <KeyValue columns={1} items={[{ label: "Your remarks", value: r.employee_remarks }]} />}
          {r.hr_remarks && (
            <Alert tone={r.status === "REJECTED" ? "danger" : "info"} title={r.status === "REJECTED" ? "Reason for rejection" : "HR remarks"}>
              {r.hr_remarks}
            </Alert>
          )}
          <div className={styles.actions}><ViewDocumentButton document={r.document} load={loadDocument} title="Your document" /></div>
        </div>
      )}
    </Modal>
  );
};

const MyBankChangeRequestsPage = () => {
  const [openId, setOpenId] = useState(null);
  const load = useCallback(() => bankChangeApiService.me.list(), []);
  const { data, loading, error, reload } = useLoader(load, "Could not load your bank change requests.");
  const rows = data || [];
  const pending = rows.some((r) => r.status === "PENDING_HR");

  return (
    <Page>
      <PageHeader
        subtitle="Every bank account change you have requested, with HR's decision and remarks."
        actions={<Button variant="primary" iconLeft={Plus} to="/portal/bank-change" disabled={pending || loading}>New bank change request</Button>}
      />
      {pending && <Alert tone="info" title="A request is awaiting HR approval">You can submit another one after HR decides on it.</Alert>}
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title="My bank change requests">
        <DataTable columns={COLUMNS} rows={rows} loading={loading} caption="My bank change requests" pagination
          defaultSort={{ key: "submitted_at", direction: "desc" }} onRowClick={(r) => setOpenId(r.id)}
          emptyState={{ icon: Landmark, title: "No bank change requests", text: "Requests you submit will be listed here." }}
          rowActions={(r) => <Button size="sm" variant="ghost" onClick={() => setOpenId(r.id)}>View</Button>} />
      </Card>
      {openId && <RequestModal id={openId} onClose={() => setOpenId(null)} />}
    </Page>
  );
};

export default MyBankChangeRequestsPage;
