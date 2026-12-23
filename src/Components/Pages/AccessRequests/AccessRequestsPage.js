// HR review of sign-in access requests: Email OTP (personal email) and
// Microsoft accounts that are not linked to a login yet.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, ShieldCheck, ShieldOff, X } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, Modal, Page, PageHeader, SearchInput, SegmentedControl,
  Textarea, Toolbar, useToast,
} from "../../../ui";
import { accessRequestApiService } from "../../../services/accessRequestApiService";
import styles from "./AccessRequestsPage.module.css";

const STATUS_TONES = { PENDING: "warning", APPROVED: "success", REJECTED: "danger", REVOKED: "danger" };
const METHOD_LABELS = { EMAIL_OTP: "Email OTP", MICROSOFT: "Microsoft" };
const METHOD_FILTERS = [
  { value: "ALL", label: "All methods" },
  { value: "EMAIL_OTP", label: "Email OTP" },
  { value: "MICROSOFT", label: "Microsoft" },
];

const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString("en-IN") : "");

const ApproveModal = ({ row, onClose, onConfirm, busy }) => {
  const [search, setSearch] = useState("");
  const [found, setFound] = useState([]);
  const [selected, setSelected] = useState(null);
  const needsEmployee = !row.employee_id;
  const suggestion = row.suggested_employee || null;

  useEffect(() => {
    if (!needsEmployee) return undefined;
    const timer = setTimeout(() => {
      accessRequestApiService
        .employeeOptions(search)
        .then((list) => setFound(Array.isArray(list) ? list : []))
        .catch(() => setFound([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, needsEmployee]);

  // The suggested employee (same registered email) is listed first, never pre-selected.
  const options = useMemo(
    () => (suggestion ? [suggestion, ...found.filter((o) => o.id !== suggestion.id)] : found),
    [suggestion, found]
  );

  return (
    <Modal
      open
      onClose={onClose}
      title="Approve access"
      size="sm"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" loading={busy} disabled={needsEmployee && !selected}
            onClick={() => onConfirm(needsEmployee ? selected.id : undefined)}>
            Approve
          </Button>
        </>
      }
    >
      <p className={styles.modalText}>
        Allow <strong>{row.email}</strong> to sign in with {METHOD_LABELS[row.auth_method] || row.auth_method}
        {row.employee_name ? <> as <strong>{row.employee_name}</strong> ({row.employee_code})</> : null}?
      </p>
      {needsEmployee && (
        <>
          <Alert tone="warning" title="Select the employee">
            {suggestion
              ? "This request is not linked to an employee yet. Select the employee below to confirm the match."
              : "This email is not registered to exactly one employee. Pick the employee it belongs to."}
            {" "}No new employee account is created.
          </Alert>
          <FormField label="Employee">
            <SearchInput value={search} onChange={setSearch} placeholder="Search by name or ID" />
          </FormField>
          <div className={styles.options} role="radiogroup" aria-label="Employee">
            {options.length === 0 && <span className={styles.muted}>No active employees found.</span>}
            {options.map((o) => (
              <label key={o.id} className={`${styles.option} ${selected?.id === o.id ? styles.optionSelected : ""}`}>
                <input type="radio" name="employee" checked={selected?.id === o.id} onChange={() => setSelected(o)} />
                <span>
                  {o.employee_code} · {o.name}
                  {suggestion && o.id === suggestion.id && <Badge tone="info" size="sm"> Email match</Badge>}
                </span>
              </label>
            ))}
          </div>
          {selected && <p className={styles.modalText}>Selected: <strong>{selected.employee_code} · {selected.name}</strong></p>}
        </>
      )}
    </Modal>
  );
};

const ReasonModal = ({ row, mode, onClose, onConfirm, busy }) => {
  const [reason, setReason] = useState("");
  const revoke = mode === "revoke";
  return (
    <Modal
      open
      onClose={onClose}
      title={revoke ? "Revoke access" : "Reject request"}
      size="sm"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" loading={busy} disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>
            {revoke ? "Revoke access" : "Reject request"}
          </Button>
        </>
      }
    >
      <p className={styles.modalText}>
        {revoke ? "Revoke the access of" : "Reject the request from"} <strong>{row.email}</strong>?
        {revoke && " Their current sessions stop working immediately."}
      </p>
      <FormField label={revoke ? "Reason for revoking" : "Reason for rejecting"} required help="Shown to the employee.">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
      </FormField>
    </Modal>
  );
};

const ReviewModal = ({ row, onClose, onApprove, onReject, onRevoke }) => {
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    accessRequestApiService.get(row.id).then(setDetail).catch(() => setDetail(null));
  }, [row.id]);
  const info = detail || row;
  return (
    <Modal
      open
      onClose={onClose}
      title="Review access request"
      size="md"
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {info.status === "PENDING" && <Button iconLeft={X} onClick={onReject}>Reject</Button>}
          {info.status === "APPROVED" && <Button iconLeft={ShieldOff} onClick={onRevoke}>Revoke</Button>}
          {info.status !== "APPROVED" && <Button variant="primary" iconLeft={Check} onClick={onApprove}>Approve</Button>}
        </>
      }
    >
      <div className={styles.details}>
        <span className={styles.muted}>Email</span><span>{info.email}</span>
        <span className={styles.muted}>Employee</span>
        <span>{info.employee_name ? `${info.employee_name} (${info.employee_code})` : "Not matched - HR must select the employee"}</span>
        <span className={styles.muted}>Employee status</span><span>{info.employee_status || "-"}</span>
        <span className={styles.muted}>Method</span><span>{METHOD_LABELS[info.auth_method] || info.auth_method}</span>
        <span className={styles.muted}>Verification</span><span>{info.otp_verified ? "Verified" : "Not verified"}</span>
        <span className={styles.muted}>Requested</span><span>{formatDateTime(info.requested_at)}</span>
        <span className={styles.muted}>Status</span><span>{info.status}</span>
        {info.decided_at && (
          <>
            <span className={styles.muted}>Decision</span>
            <span>{info.decided_by_username} · {formatDateTime(info.decided_at)}{info.decision_reason ? ` · ${info.decision_reason}` : ""}</span>
          </>
        )}
      </div>
      <h4 className={styles.historyTitle}>History</h4>
      {detail?.history?.length ? (
        <ul className={styles.history}>
          {detail.history.map((h, i) => (
            <li key={i}>
              <span className={styles.muted}>{formatDateTime(h.created_at)}</span>
              <span>{h.summary}{h.actor_username ? ` (${h.actor_username})` : ""}</span>
            </li>
          ))}
        </ul>
      ) : (
        <span className={styles.muted}>{detail ? "No history yet." : "Loading..."}</span>
      )}
    </Modal>
  );
};

const AccessRequestsPage = () => {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [rows, setRows] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return accessRequestApiService
      .list({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        authMethod: methodFilter === "ALL" ? undefined : methodFilter,
      })
      .then((data) => {
        setRows(data.items);
        setPendingCount(data.pending_count);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load access requests."))
      .finally(() => setLoading(false));
  }, [statusFilter, methodFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.email, r.employee_name, r.employee_code].some((v) => v && v.toLowerCase().includes(term))
    );
  }, [rows, search]);

  const decide = async (action, successText) => {
    setBusy(true);
    try {
      await action();
      toast.success(successText);
      setDialog(null);
      await load();
    } catch (err) {
      toast.error(err.message || "The request could not be updated.");
    } finally {
      setBusy(false);
    }
  };

  const statusOptions = [
    { value: "PENDING", label: pendingCount ? `Pending (${pendingCount})` : "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "REVOKED", label: "Revoked" },
    { value: "ALL", label: "All" },
  ];

  const columns = [
    {
      key: "employee_name",
      header: "Employee",
      render: (row) => (
        <span className={styles.stacked}>
          <span className={styles.name}>{row.employee_name || "Not matched to an employee"}</span>
          <span className={styles.muted}>{row.employee_code || "Needs HR review"}</span>
        </span>
      ),
    },
    { key: "email", header: "Email", render: (row) => row.email },
    {
      key: "auth_method",
      header: "Method",
      render: (row) => <Badge tone="info" size="sm">{METHOD_LABELS[row.auth_method] || row.auth_method}</Badge>,
    },
    {
      key: "otp",
      header: "Verification",
      render: (row) => (
        <Badge tone={row.otp_verified ? "success" : "neutral"} size="sm">
          {row.otp_verified ? (row.auth_method === "EMAIL_OTP" ? "OTP verified" : "Verified") : "Not verified"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={STATUS_TONES[row.status] || "neutral"} size="sm" dot>
          {row.status.charAt(0) + row.status.slice(1).toLowerCase()}
        </Badge>
      ),
    },
    { key: "requested_at", header: "Requested", render: (row) => formatDateTime(row.requested_at) },
    {
      key: "decision",
      header: "Decision",
      render: (row) =>
        row.decided_at ? (
          <span className={styles.stacked}>
            <span>{row.decided_by_username || "Unknown administrator"} · {formatDateTime(row.decided_at)}</span>
            {row.decision_reason && <span className={styles.muted}>{row.decision_reason}</span>}
          </span>
        ) : (
          <span className={styles.muted}>-</span>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <span className={styles.actions}>
          <Button size="sm" iconLeft={Eye} onClick={() => setDialog({ type: "review", row })}>Review</Button>
          {row.status !== "APPROVED" && (
            <Button size="sm" variant="primary" iconLeft={Check} onClick={() => setDialog({ type: "approve", row })}>
              Approve
            </Button>
          )}
          {row.status === "PENDING" && (
            <Button size="sm" iconLeft={X} onClick={() => setDialog({ type: "reject", row })}>Reject</Button>
          )}
          {row.status === "APPROVED" && (
            <Button size="sm" iconLeft={ShieldOff} onClick={() => setDialog({ type: "revoke", row })}>Revoke</Button>
          )}
        </span>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        subtitle="Employees who sign in with a personal email (verified by a one-time code) or an unlinked Microsoft account need your approval before they can use HRMS."
      />
      {error && <Alert tone="danger" title="Access requests could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <Toolbar inset>
          <SegmentedControl ariaLabel="Request status" value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
          <SegmentedControl ariaLabel="Sign-in method" value={methodFilter} onChange={setMethodFilter} options={METHOD_FILTERS} />
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, ID or email..." />
        </Toolbar>
        <DataTable stackOnMobile
          columns={columns}
          rows={visibleRows}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [10, 25, 50, 100] }}
          emptyState={{ icon: ShieldCheck, title: statusFilter === "PENDING" ? "No pending requests" : "No requests found" }}
          caption="Access requests"
        />
      </Card>

      {dialog?.type === "review" && (
        <ReviewModal row={dialog.row} onClose={() => setDialog(null)}
          onApprove={() => setDialog({ type: "approve", row: dialog.row })}
          onReject={() => setDialog({ type: "reject", row: dialog.row })}
          onRevoke={() => setDialog({ type: "revoke", row: dialog.row })} />
      )}
      {dialog?.type === "approve" && (
        <ApproveModal row={dialog.row} busy={busy} onClose={() => setDialog(null)}
          onConfirm={(employeeId) => decide(() => accessRequestApiService.approve(dialog.row.id, employeeId), "Access approved.")} />
      )}
      {(dialog?.type === "reject" || dialog?.type === "revoke") && (
        <ReasonModal row={dialog.row} mode={dialog.type} busy={busy} onClose={() => setDialog(null)}
          onConfirm={(reason) =>
            dialog.type === "reject"
              ? decide(() => accessRequestApiService.reject(dialog.row.id, reason), "Request rejected.")
              : decide(() => accessRequestApiService.revoke(dialog.row.id, reason), "Access revoked.")} />
      )}
    </Page>
  );
};

export default AccessRequestsPage;
