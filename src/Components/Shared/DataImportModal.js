// Generic go-live import: download the pre-filled template -> upload ->
// preview every row (new / update / unchanged / skipped / error with the
// changes and warnings) -> commit the rows without errors.
import React, { useMemo, useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { Alert, Badge, Button, DataTable, Modal, SegmentedControl } from "../../ui";
import { cx } from "../../ui/utils";
import { dataImportApiService } from "../../services/dataImportApiService";
import ImportFormatGuide from "./ImportFormatGuide";
import styles from "./DataImportModal.module.css";

const ACTIONS = {
  new: { label: "New", tone: "success" },
  update: { label: "Update", tone: "info" },
  unchanged: { label: "Unchanged", tone: "neutral" },
  skipped: { label: "Skipped", tone: "neutral" },
  error: { label: "Error", tone: "danger" },
};

const FILTERS = [
  { value: "changes", label: "To save" },
  { value: "issues", label: "Errors & warnings" },
  { value: "all", label: "All rows" },
];

const fileSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const Lines = ({ items, className }) => (items || []).map((text, i) => (
  <div key={i} className={className}>{text}</div>
));

// Imports with a custom row editor share the same accessible dialog and step layout.
const DataImportModal = ({ title, onClose, children, preview, result, busy, footer, error, ...props }) =>
  children ? (
    <Modal open onClose={() => !busy && onClose()} size={preview && !result ? "xl" : "md"}
      title={`Import ${title.toLowerCase()}`}
      subtitle={result ? "Finished" : preview ? "Step 2 of 2 · Review and confirm" : "Step 1 of 2 · Choose the file"}
      closeOnOverlay={!busy} closeOnEsc={!busy} footer={footer}>
      <div className={styles.stack}>
        {error && <Alert tone="danger" title="Import problem">{error}</Alert>}
        {children}
      </div>
    </Modal>
  ) : <StandardImport {...props} title={title} onClose={onClose}/>;

const StandardImport = ({ kind, title, spec, onClose, onImported }) => {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [filter, setFilter] = useState("changes");
  const [busy, setBusy] = useState(false);
  const [templateBusy, setTemplateBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const downloadTemplate = async () => {
    setTemplateBusy(true);
    setError("");
    try {
      await dataImportApiService.downloadTemplate(kind);
    } catch (err) {
      setError(err.message || "Could not download the template.");
    } finally {
      setTemplateBusy(false);
    }
  };

  const choose = (selected) => {
    setFile(selected || null);
    setPreview(null);
    setError("");
  };

  const runPreview = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await dataImportApiService.preview(kind, file);
      setPreview(data);
      setFilter(data.summary.new + data.summary.update > 0 ? "changes" : "issues");
    } catch (err) {
      setError(err.message || "Could not read the file.");
    } finally {
      setBusy(false);
    }
  };

  const runCommit = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await dataImportApiService.commit(kind, preview.batch_id);
      setResult(data);
      if (onImported) onImported(data);
    } catch (err) {
      setError(err.message || "Import failed; nothing was saved.");
    } finally {
      setBusy(false);
    }
  };

  const toSave = preview ? preview.summary.new + preview.summary.update : 0;
  const rows = useMemo(() => {
    if (!preview) return [];
    if (filter === "changes") return preview.rows.filter((r) => r.action === "new" || r.action === "update");
    if (filter === "issues") return preview.rows.filter((r) => r.errors.length || r.warnings.length);
    return preview.rows;
  }, [preview, filter]);

  const columns = [
    { key: "row_number", header: "Row", width: 64 },
    {
      key: "employee",
      header: "Employee",
      width: 220,
      render: (r) => (
        <span className={styles.stacked}>
          <span>{r.name || "-"}</span>
          <span className={styles.muted}>{r.employee_code || "No ID"}</span>
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      width: 110,
      render: (r) => <Badge tone={ACTIONS[r.action].tone} size="sm">{ACTIONS[r.action].label}</Badge>,
    },
    {
      key: "details",
      header: "Details",
      render: (r) => (
        <div>
          <Lines items={r.changes} className={styles.change} />
          <Lines items={r.errors} className={styles.error} />
          <Lines items={r.warnings} className={styles.warning} />
        </div>
      ),
    },
  ];

  let body;
  if (result) {
    const saved = result.result.saved;
    body = (
      <Alert tone="success" title="Import complete">
        {saved} employee{saved === 1 ? "" : "s"} saved, {result.summary.unchanged} unchanged
        {result.summary.error ? `, ${result.summary.error} row(s) with errors were not saved` : ""}.
      </Alert>
    );
  } else if (preview) {
    const s = preview.summary;
    body = (
      <div className={styles.stack}>
        <div className={styles.summary}>
          {[["new", "New"], ["update", "Update"], ["unchanged", "Unchanged"], ["skipped", "Skipped"], ["error", "Errors"]].map(([key, label]) => (
            <div key={key} className={styles.summaryItem}>
              <span className={styles.summaryValue}>{s[key]}</span>
              <span className={styles.summaryLabel}>{label}</span>
            </div>
          ))}
        </div>
        {s.error > 0 && (
          <Alert tone="warning" title={`${s.error} row(s) have errors`}>
            They are left out. Fix them in the file and upload it again; rows already saved will show as Unchanged.
          </Alert>
        )}
        <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} size="sm" ariaLabel="Rows to show" />
        <DataTable columns={columns} rows={rows} rowKey="row_number" dense maxHeight={420}
          emptyState={{ title: "No rows here", text: "Pick another filter to see the other rows." }}
          caption={`${title} preview`} />
      </div>
    );
  } else {
    body = (
      <div className={styles.stack}>
        <ImportFormatGuide spec={spec} onTemplate={downloadTemplate} templateBusy={templateBusy}
          templateLabel="Download pre-filled template" />
        <button
          type="button"
          className={cx(styles.dropZone, dragOver && styles.dropZoneActive, file && styles.dropZoneFilled)}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); choose(e.dataTransfer.files && e.dataTransfer.files[0]); }}
          onClick={() => inputRef.current && inputRef.current.click()}
        >
          {file ? <FileSpreadsheet className={styles.dropIcon} aria-hidden="true" /> : <UploadCloud className={styles.dropIcon} aria-hidden="true" />}
          <span className={styles.dropTitle}>{file ? file.name : "Drag & drop the .xlsx here, or click to choose a file"}</span>
          <span className={styles.muted}>{file ? `${fileSize(file.size)} · click to choose another file` : "Excel workbook, .xlsx only"}</span>
        </button>
        <input ref={inputRef} type="file" accept=".xlsx" className="sr-only" tabIndex={-1}
          onChange={(e) => choose(e.target.files && e.target.files[0])} />
      </div>
    );
  }

  const footer = result ? (
    <Button variant="primary" onClick={onClose}>Done</Button>
  ) : (
    <>
      {preview && <Button className={styles.back} onClick={() => setPreview(null)} disabled={busy}>Back</Button>}
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      {preview ? (
        <Button variant="primary" onClick={runCommit} disabled={busy || toSave === 0} loading={busy}>
          {toSave === 0 ? "Nothing to save" : `Save ${toSave} row${toSave === 1 ? "" : "s"}`}
        </Button>
      ) : (
        <Button variant="primary" onClick={runPreview} disabled={!file || busy} loading={busy}>Preview</Button>
      )}
    </>
  );

  return (
    <DataImportModal title={title} onClose={onClose} preview={preview} result={result}
      busy={busy} footer={footer} error={error}>{body}</DataImportModal>
  );
};

export default DataImportModal;
