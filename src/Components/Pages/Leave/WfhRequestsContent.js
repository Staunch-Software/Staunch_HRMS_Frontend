import React, { useCallback, useEffect, useState } from "react";
import { House } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import DataTable from "../../../ui/DataTable";
import Alert from "../../../ui/Alert";
import { useToast } from "../../../ui/Toast";
import { ApprovalActions, CommentModal, PersonCell, StatusCell, useEmployees } from "./LeaveShared";
import ApprovalStats from "./ApprovalStats";
import ApprovalFilters from "./ApprovalFilters";
import { formatDays } from "../../../services/leaveApiService";
import { describeWfhRange, wfhApiService } from "../../../services/wfhApiService";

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
  { key: "dates", header: "Dates", sortable: true, minWidth: 170, sortValue: (r) => r.from_date, render: (r) => describeWfhRange(r) },
  { key: "days", header: "Days", align: "right", sortable: true, sortValue: (r) => Number(r.days), render: (r) => formatDays(r.days) },
  { key: "reason", header: "Reason", render: (r) => <span className={styles.reason} title={r.reason || undefined}>{r.reason || "-"}</span> },
  { key: "status", header: "Status", sortable: true, render: (r) => <StatusCell row={r} /> },
  { key: "manager", header: "Manager decision", minWidth: 140,
    render: (r) => (
      <Decision by={r.manager_action_by} comment={r.manager_comment}
        fallback={r.recorded_by_hr ? "Recorded by HR" : r.manager_id ? r.manager_name : "No manager step"} />
    ) },
  { key: "hr", header: "HR", minWidth: 110, render: (r) => <Decision by={r.hr_action_by} comment={r.hr_comment} fallback="-" /> },
];

const PAST = { approve: "approved", reject: "rejected", cancel: "cancelled" };

const WfhRequestsContent = () => {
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
    return wfhApiService.hr
      .list(filters)
      .then((data) => {
        setRows(data || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load WFH requests."))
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
    await wfhApiService.hr[action](row.id, comment);
    setModal(null);
    toast.success(`WFH of ${row.employee_name || row.employee_code} ${PAST[action]}.`);
    refresh();
  };

  return (
    <>
      <PageHeader subtitle="Work-from-home requests. Approved WFH days count as present in attendance without a punch; the department manager approves first, then HR." />
      <ApprovalStats kind="wfh" reloadKey={reloadKey} onFilter={(status) => setFilters((f) => ({ ...f, status }))} />
      {error && <Alert tone="danger" title="Could not load WFH requests">{error}</Alert>}
      <Card padding="none">
        <ApprovalFilters filters={filters} onChange={setFilters} employees={employees} onRefresh={refresh} loading={loading} />
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          emptyState={{ icon: House, title: "No WFH requests", text: "No work-from-home requests match these filters." }}
          rowActions={(row) => <ApprovalActions row={row} onAction={(action, r) => setModal({ action, row: r })} />}
          caption="WFH requests"
        />
      </Card>
      {modal && (
        <CommentModal
          action={modal.action}
          subject={`WFH of ${modal.row.employee_name || modal.row.employee_code}, ${describeWfhRange(modal.row)}`}
          cancelNote="Cancelled WFH days are evaluated from attendance punches again."
          onConfirm={runAction}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
};

export default WfhRequestsContent;
