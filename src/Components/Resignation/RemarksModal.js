// Confirmation dialog with a remarks box. `required` makes the remarks mandatory
// (rejections). Errors from onConfirm stay in the dialog so nothing is lost.
import React, { useState } from "react";
import styles from "./Resignation.module.css";
import { Alert, Button, FormField, Modal, Textarea } from "../../ui";

const RemarksModal = ({
  title, subtitle, intro, label = "Remarks", required = false, confirmLabel = "Confirm", danger = false,
  size = "sm", onConfirm, onClose, children, canConfirm = true,
}) => {
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);

  const missing = required && !remarks.trim();

  const submit = async () => {
    setTried(true);
    if (missing || !canConfirm) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm(remarks.trim());
    } catch (err) {
      setError(err.message || "The action failed.");
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size={size}
      title={title}
      subtitle={subtitle}
      onClose={() => !busy && onClose()}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={submit}>{confirmLabel}</Button>
        </>
      }
    >
      <div className={styles.body}>
        {error && <Alert tone="danger">{error}</Alert>}
        {intro && <p className={styles.text}>{intro}</p>}
        {children}
        <FormField label={label} required={required} optional={!required}
          error={tried && missing ? "Remarks are required." : undefined}>
          <Textarea data-autofocus value={remarks} maxLength={4000} rows={3} onChange={(e) => setRemarks(e.target.value)} />
        </FormField>
      </div>
    </Modal>
  );
};

export default RemarksModal;
