import React, { useCallback, useEffect, useState } from "react";
import { Clock } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import DataTable from "../../../ui/DataTable";
import Alert from "../../../ui/Alert";
import Badge from "../../../ui/Badge";
import { useToast } from "../../../ui/Toast";
import { ApprovalActions, CommentModal, PersonCell, StatusCell, useEmployees } from "./LeaveShared";
import ApprovalStats from "./ApprovalStats";
import ApprovalFilters from "./ApprovalFilters";
import { formatDate, formatTime, leaveApiService } from "../../../services/leaveApiService";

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
  { key: "date", header: "Date", sortable: true, render: (r) => formatDate(r.date) },
  { key: "time", header: "Time", render: (r) => `${formatTime(r.from_time)} - ${formatTime(r.to_time)}` },
  { key: "minutes", header: "Minutes", align: "right", sortable: true,
    render: (r) => (
      <span className={styles.balance}>
        <span>{r.minutes}</span>
        {r.override_limits && <Badge tone="warning" size="sm">over limit</Badge>}
      </span>
    ) },
  { key: "reason", header: "Reason", render: (r) => <span className={styles.reason} title={r.reason || undefined}>{r.reason || "-"}</span> },
  { key: "status", header: "Status", sortable: true, render: (r) => <StatusCell row={r} /> },
  { key: "manager", header: "Manager decision", minWidth: 140,
    render: (r) => (
      <Decision by={r.manager_action_by} comment={r.manager_comment}
        fallback={r.recorded_by_hr ? "Recorded by HR" : r.manager_id ? r.manager_name : "No manager step"} />
    ) },
  { key: "hr", header: "HR", minWidth: 110, render: (r) => <Decision by={r.hr_action_by} comment={r.hr_comment} fallback="-" /> },
];

const PermissionRequestsContent = () => {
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
    return leaveApiService.hr
      .listPermissions(filters)
      .then((data) => {
        setRows(data || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load permission requests."))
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
    const call = {
      approve: leaveApiService.hr.approvePermission,
      reject: leaveApiService.hr.rejectPermission,
      cancel: leaveApiService.hr.cancelPermission,
    }[action];
    await call(row.id, comment);
    setModal(null);
    toast.success(`Permission of ${row.employee_name || row.employee_code} ${{ approve: "approved", reject: "rejected", cancel: "cancelled" }[action]}.`);
    refresh();
  };

  return (
    <>
      <PageHeader subtitle="Short permissions (late arrival / early leaving). Limits come from Attendance Settings; HR-recorded permissions over the limits are marked as overrides." />
      <ApprovalStats kind="permission" reloadKey={reloadKey} onFilter={(status) => setFilters((f) => ({ ...f, status }))} />
      {error && <Alert tone="danger" title="Could not load permission requests">{error}</Alert>}
      <Card padding="none">
        <ApprovalFilters filters={filters} onChange={setFilters} employees={employees} onRefresh={refresh} loading={loading} />
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          emptyState={{ icon: Clock, title: "No permission requests", text: "No permission requests match these filters." }}
          rowActions={(row) => <ApprovalActions row={row} onAction={(action, r) => setModal({ action, row: r })} />}
          caption="Permission requests"
        />
      </Card>
      {modal && (
        <CommentModal
          action={modal.action}
          subject={`Permission of ${modal.row.employee_name || modal.row.employee_code} on ${formatDate(modal.row.date)}`}
          onConfirm={runAction}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
};

export default PermissionRequestsContent;
