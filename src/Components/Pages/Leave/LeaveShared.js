import React, { useEffect, useState } from "react";
import { Ban, Check, X } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import IconButton from "../../../ui/IconButton";
import Alert from "../../../ui/Alert";
import FormField from "../../../ui/FormField";
import Textarea from "../../../ui/Textarea";
import { StatusPill } from "../../../ui/Badge";
import { STATUS_LABELS, leaveApiService } from "../../../services/leaveApiService";

export const STATUS_FILTERS = [
  { value: "PENDING", label: "Pending (all steps)" },
  { value: "PENDING_MANAGER", label: "Pending with manager" },
  { value: "PENDING_HR", label: "Pending with HR" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "", label: "All" },
];

export const isPending = (row) => row.status === "PENDING_MANAGER" || row.status === "PENDING_HR";

export const StatusBadge = ({ status, size }) => <StatusPill status={status} label={STATUS_LABELS[status] || status} size={size} />;

// Status pill with the workflow step underneath.
export const StatusCell = ({ row }) => (
  <span className={styles.stack}>
    <StatusBadge status={row.status} size="sm" />
    {row.step && <span className={styles.muted}>{row.step}</span>}
  </span>
);

export const PersonCell = ({ name, code }) => (
  <span className={styles.stack}>
    <span className={styles.name}>{name || code}</span>
    <span className={styles.muted}>{code}</span>
  </span>
);

// Approve / reject (once the manager has approved, i.e. pending with HR) and
// cancel (pending or approved) buttons of a queue row.
export const ApprovalActions = ({ row, onAction }) => (
  <>
    {row.status === "PENDING_MANAGER" && <span className={styles.muted}>With manager</span>}
    {row.status === "PENDING_HR" && (
      <>
        <Button size="sm" variant="soft" iconLeft={Check} onClick={() => onAction("approve", row)}>
          Approve
        </Button>
        <IconButton size="sm" icon={X} label="Reject" onClick={() => onAction("reject", row)} className={styles.reject} />
      </>
    )}
    {(isPending(row) || row.status === "APPROVED") && (
      <IconButton size="sm" icon={Ban} label="Cancel" onClick={() => onAction("cancel", row)} />
    )}
  </>
);

const ACTION_TITLES = { approve: "Approve", reject: "Reject", cancel: "Cancel" };

// Asks for an optional comment before approve / reject / cancel.
export const CommentModal = ({ action, subject, onConfirm, onClose, cancelNote, children }) => {
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm(comment.trim());
    } catch (err) {
      setError(err.message || "The action failed.");
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={() => !busy && onClose()}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      title={`${ACTION_TITLES[action]} request`}
      subtitle={subject}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Close</Button>
          <Button variant={action === "approve" ? "primary" : "danger"} loading={busy} onClick={submit}>
            {busy ? "Saving..." : ACTION_TITLES[action]}
          </Button>
        </>
      }
    >
      <div className={styles.modalBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        {children}
        <FormField label="Comment" optional={action === "approve"} help={action === "approve" ? undefined : "Recommended"}>
          <Textarea data-autofocus value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
        </FormField>
        {action === "cancel" && (
          <p className={styles.note}>{cancelNote || "Cancelling an approved leave returns the days to the balance."}</p>
        )}
      </div>
    </Modal>
  );
};

export const employeeLabel = (e) =>
  `${e.employee_code} - ${[e.first_name, e.middle_name, e.last_name].filter(Boolean).join(" ")}`;

// Loads the employee list once for HR pickers and filters.
export const useEmployees = () => {
  const [employees, setEmployees] = useState([]);
  useEffect(() => {
    let alive = true;
    leaveApiService.hr
      .listEmployees()
      .then((rows) => {
        if (alive) setEmployees([...(rows || [])].sort((a, b) => a.employee_code.localeCompare(b.employee_code)));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return employees;
};

export const Warnings = ({ items }) =>
  items && items.length > 0 ? (
    <Alert tone="warning" title="Recorded with warnings">
      <ul className={styles.list}>
        {items.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </Alert>
  ) : null;
