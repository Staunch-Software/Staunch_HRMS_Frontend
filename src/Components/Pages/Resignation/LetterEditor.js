// Edit, preview and save the relieving / experience letter of one resignation.
import React, { useState } from "react";
import { Eye, Save } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, DateInput, FormField, KeyValue, TextInput, Textarea, humanize, useToast } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import PdfPreviewModal from "../../Resignation/PdfPreviewModal";
import { DOC_EDITABLE, currentDocuments, docTypeLabel, resignationApiService } from "../../../services/resignationApiService";

const blankToNull = (v) => (v && String(v).trim() ? String(v).trim() : null);

const dataItems = (data = {}) =>
  Object.entries(data)
    .filter(([, v]) => ["string", "number"].includes(typeof v) && v !== "")
    .map(([k, v]) => ({ label: humanize(k), value: String(v) }));

const LetterEditor = ({ resignation: r, docType, onSaved }) => {
  const toast = useToast();
  const doc = currentDocuments(r.documents)[docType];
  const label = docTypeLabel(docType);
  const editable = !doc || DOC_EDITABLE.includes(doc.status);
  const allowed = editable && (doc ? r.status === "HR_APPROVED" : r.actions?.can_generate_documents);

  const [fields, setFields] = useState({
    letter_date: doc?.fields?.letter_date || "",
    signatory_name: doc?.fields?.signatory_name || "",
    signatory_designation: doc?.fields?.signatory_designation || "",
    additional_text: doc?.fields?.additional_text || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  const set = (name) => (e) => setFields((f) => ({ ...f, [name]: e.target.value }));
  const payload = () => ({
    letter_date: blankToNull(fields.letter_date),
    signatory_name: blankToNull(fields.signatory_name),
    signatory_designation: blankToNull(fields.signatory_designation),
    additional_text: blankToNull(fields.additional_text),
  });

  const openPreview = () => {
    const body = payload();
    if (editable) setPreview({ load: () => resignationApiService.hr.previewDocument(r.id, docType, body) });
    else setPreview({ load: () => resignationApiService.hr.documentPdf(r.id, doc.id) });
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const api = resignationApiService.hr;
      const updated = doc ? await api.updateDocument(r.id, doc.id, payload()) : await api.generateDocument(r.id, docType, payload());
      toast.success(doc ? `${label} updated.` : `${label} generated as a draft.`);
      onSaved(updated);
    } catch (err) {
      setError(err.message || "Could not save the letter.");
    } finally {
      setSaving(false);
    }
  };

  const items = dataItems(doc?.data);
  return (
    <div className={styles.body}>
      {error && <Alert tone="danger">{error}</Alert>}
      {!doc && !allowed && (
        <Alert tone="info" title={`The ${label} cannot be generated yet`}>
          Confirm the last working day and complete or waive every exit checklist item first.
        </Alert>
      )}
      {doc && !editable && (
        <Alert tone="info">This letter is &ldquo;{doc.status_label}&rdquo; and can no longer be edited.</Alert>
      )}
      {doc?.status === "REJECTED_BY_MANAGER" || doc?.status === "REJECTED_BY_HR" ? (
        <Alert tone="warning" title="Returned for correction">
          {doc.status === "REJECTED_BY_HR" ? doc.hr_remarks : doc.manager_remarks || "No remarks were given."}
        </Alert>
      ) : null}
      <FormGrid>
        <FormField label="Letter date" help="Defaults to today.">
          <DateInput value={fields.letter_date} onChange={set("letter_date")} disabled={!allowed || saving} />
        </FormField>
        <FormField label="Signatory name" optional>
          <TextInput value={fields.signatory_name} maxLength={150} onChange={set("signatory_name")} disabled={!allowed || saving} />
        </FormField>
        <FormField label="Signatory designation" optional>
          <TextInput value={fields.signatory_designation} maxLength={150} onChange={set("signatory_designation")} disabled={!allowed || saving} />
        </FormField>
        <FullRow>
          <FormField label="Additional text" optional help="Added to the body of the letter.">
            <Textarea rows={3} maxLength={1500} value={fields.additional_text} onChange={set("additional_text")} disabled={!allowed || saving} />
          </FormField>
        </FullRow>
      </FormGrid>
      {items.length > 0 && (
        <div>
          <div className={styles.groupHead}><span>Details taken from the employee record</span></div>
          <KeyValue columns={3} items={items} />
        </div>
      )}
      <div className={styles.actions}>
        <Button iconLeft={Eye} onClick={openPreview} disabled={!r.confirmed_last_working_day && editable}>Preview PDF</Button>
        {allowed && (
          <Button variant="primary" iconLeft={Save} loading={saving} onClick={save}>
            {doc ? "Save changes" : `Generate ${label.toLowerCase()}`}
          </Button>
        )}
      </div>
      {preview && <PdfPreviewModal title={label} subtitle={`${r.employee.name} (${r.employee.code})`} load={preview.load} onClose={() => setPreview(null)} />}
    </div>
  );
};

export default LetterEditor;
