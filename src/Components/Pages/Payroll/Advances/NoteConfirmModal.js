import React, { useEffect, useState } from "react";
import { Button, FormField, Modal, Textarea } from "../../../../ui";
import styles from "./Advances.module.css";

const NoteConfirmModal = ({ open, title, message, noteLabel = "Note", confirmLabel, danger, busy, onConfirm, onClose }) => {
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) setNote("");
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="sm"
      title={title}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Back</Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={() => onConfirm(note.trim())}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={styles.stack}>
        <p className={styles.text}>{message}</p>
        <FormField label={noteLabel} optional>
          <Textarea data-autofocus value={note} onChange={(e) => setNote(e.target.value)} />
        </FormField>
      </div>
    </Modal>
  );
};

export default NoteConfirmModal;
