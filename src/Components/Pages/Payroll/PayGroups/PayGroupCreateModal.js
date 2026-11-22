// New pay group (blank starter or copy of another group's definition) or a duplicate.
import React, { useEffect, useState } from "react";
import { Alert, Button, FormField, Modal, Select, TextInput, Textarea } from "../../../../ui";
import { payGroupApiService } from "../../../../services/payGroupApiService";
import { normCode } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const empty = { code: "", name: "", description: "", template: "" };

const PayGroupCreateModal = ({ open, mode = "new", source, groups = [], onClose, onCreated }) => {
  const duplicate = mode === "duplicate";
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setApiError("");
    setForm(
      duplicate && source
        ? { code: `${source.code}_COPY`.slice(0, 40), name: `${source.name} (copy)`, description: source.description || "", template: "" }
        : empty
    );
  }, [open, duplicate, source]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async () => {
    const next = {};
    if (!/^[A-Z][A-Z0-9_]{0,39}$/.test(form.code)) next.code = "Start with a letter; use A-Z, 0-9 and _ only.";
    if (!form.name.trim()) next.name = "Name is required.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    setApiError("");
    try {
      const body = { code: form.code, name: form.name.trim(), description: form.description.trim() || null };
      const group = duplicate
        ? await payGroupApiService.duplicatePayGroup(source.id, body)
        : await payGroupApiService.createPayGroup({ ...body, template: form.template || null });
      onCreated(group);
    } catch (err) {
      if (err.status === 409) setErrors({ code: err.message });
      else setApiError(err.message || "Could not create the pay group.");
    } finally {
      setSaving(false);
    }
  };

  const templateOptions = [
    { value: "", label: "Blank (one Basic line to start from)" },
    ...groups.map((g) => ({ value: g.id, label: `${g.name} (${g.code})` })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={duplicate ? `Duplicate ${source?.name || "pay group"}` : "New pay group"}
      subtitle={duplicate ? "Copies all lines, rates, tables and employee fields into a new group." : "You can change everything in the builder afterwards."}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {duplicate ? "Duplicate" : "Create and open"}
          </Button>
        </>
      }
    >
      <form className={styles.stack} onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        {apiError && <Alert tone="danger">{apiError}</Alert>}
        <FormField label="Name" required error={errors.name}>
          <TextInput data-autofocus value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Site X contract staff" />
        </FormField>
        <FormField label="Code" required error={errors.code} help="Short unique code used in imports and reports. Cannot be changed later.">
          <TextInput value={form.code} onChange={(e) => set("code", normCode(e.target.value))} placeholder="e.g. SITE_X" />
        </FormField>
        <FormField label="Description" optional>
          <Textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </FormField>
        {!duplicate && (
          <FormField label="Start from" help="Copy the lines and rates of an existing group, or start blank.">
            <Select options={templateOptions} value={form.template} onChange={(v) => set("template", v ?? "")} />
          </FormField>
        )}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
};

export default PayGroupCreateModal;
