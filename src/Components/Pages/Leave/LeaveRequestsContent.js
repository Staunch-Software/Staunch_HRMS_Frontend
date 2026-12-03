import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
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
import AlsoAway from "../../Shared/AlsoAway";
import { useLeaveTypes } from "../../../Contexts/LeaveTypesContext";
import { describeLeaveRange, formatDate, formatDays, leaveApiService } from "../../../services/leaveApiService";

const ManagerDecision = ({ row }) => {
  if (row.recorded_by_hr) return <span className={styles.muted}>Recorded by HR</span>;
  if (!row.manager_id) return <span className={styles.muted}>No manager step</span>;
  if (!row.manager_action_at) {
    return <span className={styles.muted}>{row.status === "PENDING_MANAGER" ? "Waiting" : "Skipped"} ({row.manager_name})</span>;
  }
  return (
    <span className={styles.stack}>
      <span>{row.status === "REJECTED" && !row.hr_action_at ? "Rejected" : "Approved"} by {row.manager_action_by}</span>
      {row.manager_comment && <span className={styles.quote}>"{row.manager_comment}"</span>}
    </span>
  );
};

const HrDecision = ({ row }) => (
  <span className={styles.stack}>
    {row.hr_action_by ? <span>{row.hr_action_by}</span> : <span className={styles.muted}>-</span>}
    {row.hr_comment && <span className={styles.quote}>"{row.hr_comment}"</span>}
    {row.cancelled_by && (
      <span className={styles.muted}>
        Cancelled by {row.cancelled_by}
        {row.cancel_comment ? `: "${row.cancel_comment}"` : ""}
      </span>
    )}
  </span>
);

const columns = [
  { key: "employee", header: "Employee", sortable: true, minWidth: 170, sortValue: (r) => r.employee_name || r.employee_code,
    render: (r) => <PersonCell name={r.employee_name} code={r.employee_code} /> },
  { key: "leave_type_code", header: "Type", sortable: true, render: (r) => <Badge tone="primary" size="sm">{r.leave_type_code}</Badge> },
  { key: "from_date", header: "Dates", sortable: true, minWidth: 170,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describeLeaveRange(r)}</span>
        <span className={styles.muted}>Applied {formatDate(r.created_at)}</span>
      </span>
    ) },
  { key: "days", header: "Days", align: "right", sortable: true, accessor: (r) => Number(r.days), render: (r) => formatDays(r.days) },
  { key: "reason", header: "Reason", render: (r) => <span className={styles.reason} title={r.reason || undefined}>{r.reason || "-"}</span> },
  { key: "status", header: "Status", sortable: true, render: (r) => <StatusCell row={r} /> },
  { key: "manager", header: "Manager decision", minWidth: 150, render: (r) => <ManagerDecision row={r} /> },
  { key: "hr", header: "HR", minWidth: 120, render: (r) => <HrDecision row={r} /> },
];

const LeaveRequestsContent = () => {
  const toast = useToast();
  const { leaveTypes } = useLeaveTypes();
  const employees = useEmployees();
  const [filters, setFilters] = useState({ status: "PENDING", employee_id: "", leave_type_id: "", date_from: "", date_to: "" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    return leaveApiService.hr
      .listLeave(filters)
      .then((data) => {
        setRows(data || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load leave requests."))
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
      approve: leaveApiService.hr.approveLeave,
      reject: leaveApiService.hr.rejectLeave,
      cancel: leaveApiService.hr.cancelLeave,
    }[action];
    await call(row.id, comment);
    setModal(null);
    toast.success(`Leave of ${row.employee_name || row.employee_code} ${{ approve: "approved", reject: "rejected", cancel: "cancelled" }[action]}.`);
    refresh();
  };

  return (
    <>
      <PageHeader subtitle="Requests go to the department manager first, then HR. HR can approve or reject at either step; approving deducts the days from the balance." />
      <ApprovalStats kind="leave" reloadKey={reloadKey} onFilter={(status) => setFilters((f) => ({ ...f, status }))} />
      {error && <Alert tone="danger" title="Could not load leave requests">{error}</Alert>}
      <Card padding="none">
        <ApprovalFilters filters={filters} onChange={setFilters} employees={employees} leaveTypes={leaveTypes}
          onRefresh={refresh} loading={loading} />
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          emptyState={{ icon: CalendarDays, title: "No leave requests", text: "No leave requests match these filters." }}
          rowActions={(row) => <ApprovalActions row={row} onAction={(action, r) => setModal({ action, row: r })} />}
          caption="Leave requests"
        />
      </Card>
      {modal && (
        <CommentModal
          action={modal.action}
          subject={`Leave of ${modal.row.employee_name || modal.row.employee_code} (${describeLeaveRange(modal.row)})`}
          onConfirm={runAction}
          onClose={() => setModal(null)}
        >
          {modal.action === "approve" && (
            <AlsoAway scope="hr" employeeId={modal.row.employee_id} from={modal.row.from_date} to={modal.row.to_date} />
          )}
        </CommentModal>
      )}
    </>
  );
};

export default LeaveRequestsContent;
