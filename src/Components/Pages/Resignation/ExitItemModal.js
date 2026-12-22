// Add / edit one exit checklist item.
import React, { useState } from "react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, FormField, Modal, Select, TextInput, Textarea } from "../../../ui";
import { CATEGORIES } from "../../../services/resignationApiService";

const ExitItemModal = ({ item, defaultCategory, onSave, onClose }) => {
  const [form, setForm] = useState({
    category: item?.category || defaultCategory || "HANDOVER",
    title: item?.title || "",
    description: item?.description || "",
    responsible_name: item?.responsible_name || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const submit = async () => {
    setTried(true);
    if (!form.title.trim()) return;
    setBusy(true);
    setError("");
    try {
      await onSave({
        category: form.category,
        title: form.title.trim(),
        description: form.description.trim() || null,
        responsible_name: form.responsible_name.trim() || null,
      });
    } catch (err) {
      setError(err.message || "Could not save the item.");
      setBusy(false);
    }
  };

  return (
    <Modal open title={item ? "Edit checklist item" : "Add checklist item"} size="md" onClose={() => !busy && onClose()}
      closeOnOverlay={!busy} closeOnEsc={!busy}
      footer={(
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" loading={busy} onClick={submit}>{item ? "Save item" : "Add item"}</Button>
        </>
      )}>
      <div className={styles.body}>
        {error && <Alert tone="danger">{error}</Alert>}
        {!item && (
          <FormField label="Category" required>
            <Select options={CATEGORIES} value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v || f.category }))} />
          </FormField>
        )}
        <FormField label="Title" required error={tried && !form.title.trim() ? "Enter a title" : undefined}>
          <TextInput data-autofocus value={form.title} maxLength={200} onChange={set("title")} />
        </FormField>
        <FormField label="Description" optional>
          <Textarea rows={3} value={form.description} maxLength={4000} onChange={set("description")} />
        </FormField>
        <FormField label="Responsible person" optional help="Who completes or confirms this item.">
          <TextInput value={form.responsible_name} maxLength={150} onChange={set("responsible_name")} />
        </FormField>
      </div>
    </Modal>
  );
};

export default ExitItemModal;
