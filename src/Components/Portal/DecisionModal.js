// Manager approve / reject with an optional comment (Team Approvals).
import React, { useState } from "react";
import styles from "./Portal.module.css";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Alert from "../../ui/Alert";
import FormField from "../../ui/FormField";
import Textarea from "../../ui/Textarea";
import { describeLeaveRange, formatDate, formatTime } from "../../services/leaveApiService";
import { describeWfhRange } from "../../services/wfhApiService";
import { describeMissedPunch } from "../../services/regularizationApiService";
import AlsoAway from "../Shared/AlsoAway";

const DecisionModal = ({ decision, onConfirm, onClose }) => {
  const { kind, row, approve } = decision;
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm(comment);
    } catch (err) {
      setError(err.message || "The action failed.");
      setBusy(false);
    }
  };

  const what =
    kind === "leave"
      ? `${row.leave_type_name}, ${describeLeaveRange(row)}`
      : kind === "wfh"
      ? `Work from home, ${describeWfhRange(row)}`
      : kind === "regularization"
      ? `Missed punch on ${describeMissedPunch(row)} (${row.reason_label})`
      : `Permission on ${formatDate(row.date)}, ${formatTime(row.from_time)} - ${formatTime(row.to_time)}`;

  return (
    <Modal
      open
      size="sm"
      onClose={() => !busy && onClose()}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      title={`${approve ? "Approve" : "Reject"} request`}
      subtitle={`${row.employee_name} (${row.employee_code})`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Close</Button>
          <Button variant={approve ? "primary" : "danger"} loading={busy} onClick={submit}>
            {approve ? "Approve" : "Reject"}
          </Button>
        </>
      }
    >
      <div className={styles.modalBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        <p className={styles.muted}>{what}</p>
        {kind === "leave" && (
          <AlsoAway scope="me" employeeId={row.employee_id} from={row.from_date} to={row.to_date} />
        )}
        <FormField label="Comment" optional>
          <Textarea data-autofocus value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} />
        </FormField>
        {approve && <p className={styles.muted}>After your approval the request goes to HR for the final approval, unless the approval workflow makes your approval final.</p>}
      </div>
    </Modal>
  );
};

export default DecisionModal;
