// Employee master Excel import: choose the master workbook -> server-side
// preview (summary + per-employee action/issues) -> commit.
import React, { useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { Alert, Button, Modal } from "../../../ui";
import { cx } from "../../../ui/utils";
import { employeeApiService } from "../../../services/employeeApiService";
import EmployeeImportPreview from "./EmployeeImportPreview";
import ImportFormatGuide from "../../Shared/ImportFormatGuide";
import { EMPLOYEE_MASTER_FORMAT } from "../../Shared/importFormats";
import styles from "./EmployeeImportModal.module.css";

const fileSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const EmployeeImportModal = ({ onClose, onImported }) => {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [templateBusy, setTemplateBusy] = useState(false);
  const fileInputRef = useRef(null);

  const downloadTemplate = async () => {
    setTemplateBusy(true);
    setError("");
    try {
      await employeeApiService.downloadMasterTemplate();
    } catch (err) {
      setError(err.message || "Could not download the template.");
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleFileSelected = (selected) => {
    setFile(selected || null);
    setPreview(null);
    setError("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files && e.dataTransfer.files[0];
    if (dropped) handleFileSelected(dropped);
  };

  const handlePreview = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setPreview(await employeeApiService.previewMasterImport(file));
    } catch (err) {
      setError(err.message || "Failed to read the workbook.");
    } finally {
      setBusy(false);
    }
  };

  const importCount = preview ? preview.summary.new + preview.summary.updated : 0;

  const handleCommit = async () => {
    if (!preview) return;
    setBusy(true);
    setError("");
    try {
      const committed = await employeeApiService.commitMasterImport(preview.batch_id);
      setResult(committed);
      if (onImported) await onImported(committed);
    } catch (err) {
      setError(err.message || "Import failed - nothing was saved.");
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  let body;
  if (result) {
    body = (
      <Alert tone="success" title="Import complete">
        <ul className={styles.resultList}>
          <li>{result.created} employee(s) created, {result.updated} updated, {result.unchanged} unchanged</li>
          <li>{result.bank_accounts_created} bank account(s) added, {result.bank_accounts_updated} updated</li>
          <li>
            {result.departments_created} department(s), {result.designations_created} designation(s) and{" "}
            {result.work_locations_created} work location(s) created
          </li>
        </ul>
      </Alert>
    );
  } else if (preview) {
    body = <EmployeeImportPreview preview={preview} />;
  } else {
    body = (
      <div className={styles.stack}>
        <p className={styles.hint}>
          Upload the employee master workbook (.xlsx). All employee sheets are combined and matched by Employee ID;
          nothing is saved until you confirm on the next screen.
        </p>
        <ImportFormatGuide spec={EMPLOYEE_MASTER_FORMAT} onTemplate={downloadTemplate} templateBusy={templateBusy} />
        <button
          type="button"
          className={cx(styles.dropZone, dragOver && styles.dropZoneActive, file && styles.dropZoneFilled)}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
        >
          {file ? <FileSpreadsheet className={styles.dropIcon} aria-hidden="true" /> : <UploadCloud className={styles.dropIcon} aria-hidden="true" />}
          <span className={styles.dropTitle}>{file ? file.name : "Drag & drop the .xlsx here, or click to choose a file"}</span>
          <span className={styles.dropMeta}>{file ? `${fileSize(file.size)} · click to choose another file` : "Excel workbook, .xlsx only"}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => handleFileSelected(e.target.files && e.target.files[0])}
        />
      </div>
    );
  }

  const footer = result ? (
    <Button variant="primary" onClick={onClose}>Done</Button>
  ) : (
    <>
      {preview && <Button className={styles.backButton} onClick={() => setPreview(null)} disabled={busy}>Back</Button>}
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      {!preview ? (
        <Button variant="primary" onClick={handlePreview} disabled={!file || busy} loading={busy}>
          {busy ? "Reading..." : "Preview"}
        </Button>
      ) : (
        <Button variant="primary" onClick={handleCommit} disabled={busy || importCount === 0} loading={busy}>
          {busy ? "Importing..." : `Import ${importCount} employee${importCount === 1 ? "" : "s"}`}
        </Button>
      )}
    </>
  );

  return (
    <Modal
      open
      onClose={close}
      size={preview && !result ? "xl" : "md"}
      title="Import employees from Excel"
      subtitle={result ? "Finished" : preview ? "Step 2 of 2 · Review and confirm" : "Step 1 of 2 · Choose the workbook"}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      footer={footer}
    >
      <div className={styles.stack}>
        {error && <Alert tone="danger" title="Import problem">{error}</Alert>}
        {body}
      </div>
    </Modal>
  );
};

export default EmployeeImportModal;
