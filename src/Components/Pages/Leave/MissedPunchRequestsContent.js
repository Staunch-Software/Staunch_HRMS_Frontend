import React, { useCallback, useEffect, useState } from "react";
import { Fingerprint } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import DataTable from "../../../ui/DataTable";
import Alert from "../../../ui/Alert";
import { useToast } from "../../../ui/Toast";
import { ApprovalActions, CommentModal, PersonCell, StatusCell, useEmployees } from "./LeaveShared";
import ApprovalStats from "./ApprovalStats";
import ApprovalFilters from "./ApprovalFilters";
import { formatDate } from "../../../services/leaveApiService";
import {
  appliedLabel,
  describeMissedPunch,
  describePunchTimes,
  regularizationApiService,
} from "../../../services/regularizationApiService";

const Decision = ({ by, comment, fallback }) =>
  by ? (
    <span className={styles.stack}>
      <span>{by}</span>
      {comment && <span className={styles.quote}>"{comment}"</span>}
    </span>
  ) : (
    <span className={styles.muted}>{fallback}</span>
  );

const columns = [
  { key: "employee", header: "Employee", sortable: true, minWidth: 170, sortValue: (r) => r.employee_name || r.employee_code,
    render: (r) => <PersonCell name={r.employee_name} code={r.employee_code} /> },
  { key: "date", header: "Date", sortable: true, minWidth: 110, sortValue: (r) => r.date, render: (r) => formatDate(r.date) },
  { key: "times", header: "Missing punch", minWidth: 140,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describePunchTimes(r)}</span>
        {appliedLabel(r) && <span className={styles.muted}>{appliedLabel(r)}</span>}
      </span>
    ) },
  { key: "reason", header: "Reason", minWidth: 160,
    render: (r) => (
      <span className={styles.stack}>
        <span>{r.reason_label}</span>
        {r.reason && <span className={styles.reason} title={r.reason}>{r.reason}</span>}
      </span>
    ) },
  { key: "status", header: "Status", sortable: true, render: (r) => <StatusCell row={r} /> },
  { key: "manager", header: "Manager decision", minWidth: 140,
    render: (r) => (
      <Decision by={r.manager_action_by} comment={r.manager_comment}
        fallback={r.manager_id ? r.manager_name : "No manager step"} />
    ) },
  { key: "hr", header: "HR", minWidth: 110, render: (r) => <Decision by={r.hr_action_by} comment={r.hr_comment} fallback="-" /> },
];

const PAST = { approve: "approved", reject: "rejected", cancel: "cancelled" };

const MissedPunchRequestsContent = () => {
  const toast = useToast();
  const employees = useEmployees();
  const [filters, setFilters] = useState({ status: "PENDING", employee_id: "", date_from: "", date_to: "" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    return regularizationApiService.hr
      .list(filters)
      .then((data) => {
        setRows(data || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load missed-punch requests."))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    load();
    setReloadKey((k) => k + 1);
  };

  const runAction = async (comment) => {
    const { action, row } = modal;
    await regularizationApiService.hr[action](row.id, comment);
    setModal(null);
    toast.success(`Missed punch of ${row.employee_name || row.employee_code} ${PAST[action]}.`);
    refresh();
  };

  return (
    <>
      <PageHeader subtitle="Employees' requests for a missing IN or OUT punch. Approval fills only the side the device did not record, as an attendance correction; the department manager approves first, then HR." />
      <ApprovalStats kind="regularization" reloadKey={reloadKey} onFilter={(status) => setFilters((f) => ({ ...f, status }))} />
      {error && <Alert tone="danger" title="Could not load missed-punch requests">{error}</Alert>}
      <Card padding="none">
        <ApprovalFilters filters={filters} onChange={setFilters} employees={employees} onRefresh={refresh} loading={loading} />
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          emptyState={{ icon: Fingerprint, title: "No missed-punch requests", text: "No missed-punch requests match these filters." }}
          rowActions={(row) => <ApprovalActions row={row} onAction={(action, r) => setModal({ action, row: r })} />}
          caption="Missed-punch requests"
        />
      </Card>
      {modal && (
        <CommentModal
          action={modal.action}
          subject={`Missed punch of ${modal.row.employee_name || modal.row.employee_code}, ${describeMissedPunch(modal.row)}`}
          cancelNote="Cancelling an approved request removes the attendance correction it made."
          onConfirm={runAction}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
};

export default MissedPunchRequestsContent;
