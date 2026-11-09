// Employee master Excel import: choose the master workbook -> server-side
// preview (summary + per-employee action/issues) -> commit. Follows the same
// two-step pattern as Payroll/ExcelUploadModal.js.
import React, { useMemo, useRef, useState } from "react";
import modalStyles from "../Payroll/ModalStyles.module.css";
import uploadStyles from "../Payroll/ExcelUploadModal.module.css";
import tableStyles from "../Payroll/UploadPreviewTable.module.css";
import styles from "./EmployeeImportModal.module.css";
import { employeeApiService } from "../../../services/employeeApiService";

const ACTION_LABELS = {
  new: "New",
  update: "Update",
  unchanged: "Unchanged",
  skipped: "Skipped",
};

const SUMMARY_ITEMS = [
  ["new", "New"],
  ["updated", "Updated"],
  ["unchanged", "Unchanged"],
  ["skipped_no_id", "Skipped (no ID)"],
  ["conflicts", "Conflicts"],
  ["warnings", "Rows with warnings"],
];

const rowHasIssues = (row) =>
  row.action === "skipped" || row.issues.some((issue) => issue.level !== "info");

const EmployeeImportModal = ({ onClose, onImported }) => {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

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

  const visibleRows = useMemo(() => {
    if (!preview) return [];
    return issuesOnly ? preview.rows.filter(rowHasIssues) : preview.rows;
  }, [preview, issuesOnly]);

  const renderBody = () => {
    if (result) {
      return (
        <div className={styles.resultBox}>
          <p className={styles.resultTitle}>Import complete.</p>
          <ul className={styles.resultList}>
            <li>{result.created} employee(s) created, {result.updated} updated, {result.unchanged} unchanged</li>
            <li>{result.bank_accounts_created} bank account(s) added, {result.bank_accounts_updated} updated</li>
            <li>
              {result.departments_created} department(s), {result.designations_created} designation(s) and{" "}
              {result.work_locations_created} work location(s) created
            </li>
          </ul>
        </div>
      );
    }
    if (!preview) {
      return (
        <>
          <p className={styles.hint}>
            Upload the employee master workbook (.xlsx). All employee sheets are combined and matched by
            Employee ID; nothing is saved until you confirm on the next screen.
          </p>
          <div
            className={`${uploadStyles.dropZone} ${dragOver ? uploadStyles.dropZoneActive : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              className={uploadStyles.hiddenInput}
              onChange={(e) => handleFileSelected(e.target.files && e.target.files[0])}
            />
            {file ? <p>{file.name}</p> : <p>Drag &amp; drop the .xlsx here, or click to choose a file.</p>}
          </div>
        </>
      );
    }
    const { summary } = preview;
    return (
      <>
        <div className={styles.summaryGrid}>
          {SUMMARY_ITEMS.map(([key, label]) => (
            <div key={key} className={styles.summaryItem}>
              <span className={styles.summaryValue}>{summary[key]}</span>
              <span className={styles.summaryLabel}>{label}</span>
            </div>
          ))}
        </div>
        <p className={styles.hint}>
          {summary.inactive} relieved employee(s) will be imported as Inactive. New records to create:{" "}
          {summary.new_departments} department(s), {summary.new_designations} designation(s),{" "}
          {summary.new_work_locations} work location(s); {summary.bank_accounts} bank account(s) to add or update.
          Sheets read: {summary.sheets_used.join(", ")}.
        </p>
        <label className={styles.filterToggle}>
          <input type="checkbox" checked={issuesOnly} onChange={(e) => setIssuesOnly(e.target.checked)} />
          Show only rows with issues
        </label>
        <div className={`${tableStyles.tableScroll} ${styles.tableScroll}`}>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Source</th>
                <th>Action</th>
                <th>Status</th>
                <th>Issues</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                const hasWarning = row.action === "skipped" || row.issues.some((i) => i.level === "warning");
                const hasConflict = row.issues.some((i) => i.level === "conflict");
                const rowClass = hasConflict || hasWarning ? tableStyles.warningRow : "";
                return (
                  <tr key={`${row.source_sheet}-${row.source_row}`} className={rowClass}>
                    <td>{row.employee_code || "-"}</td>
                    <td>{row.name || "-"}</td>
                    <td>
                      {row.source_sheet} (row {row.source_row})
                    </td>
                    <td>
                      <span className={`${styles.actionBadge} ${styles[row.action] || ""}`}>
                        {ACTION_LABELS[row.action] || row.action}
                      </span>
                      {row.changed_fields.length > 0 && (
                        <div className={styles.changedFields}>{row.changed_fields.join(", ")}</div>
                      )}
                    </td>
                    <td>{row.status || "-"}</td>
                    <td className={tableStyles.issuesCell}>
                      {row.issues.map((issue, index) => (
                        <div
                          key={index}
                          className={
                            issue.level === "info" ? styles.infoText : issue.level === "conflict" ? tableStyles.errorText : tableStyles.warningText
                          }
                        >
                          {issue.message}
                        </div>
                      ))}
                    </td>
                  </tr>
                );
              })}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={6}>No rows to show.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  return (
    <div className={uploadStyles.overlay} onClick={busy ? undefined : onClose}>
      <div className={`${uploadStyles.modal} ${styles.wideModal}`} onClick={(e) => e.stopPropagation()}>
        <div className={modalStyles.modalHeader}>
          <h3 className={modalStyles.modalTitle}>Import Employees from Excel</h3>
          <button className={modalStyles.closeButton} onClick={onClose} disabled={busy}>
            &times;
          </button>
        </div>
        <div className={modalStyles.modalBody}>
          {error && <p className={modalStyles.errorTextModal}>{error}</p>}
          {renderBody()}
        </div>
        <div className={modalStyles.modalActions}>
          {result ? (
            <button type="button" className={modalStyles.saveButton} onClick={onClose}>
              Done
            </button>
          ) : (
            <>
              {preview && (
                <button type="button" className={modalStyles.cancelButton} onClick={() => setPreview(null)} disabled={busy}>
                  Back
                </button>
              )}
              <button type="button" className={modalStyles.cancelButton} onClick={onClose} disabled={busy}>
                Cancel
              </button>
              {!preview ? (
                <button type="button" className={modalStyles.saveButton} onClick={handlePreview} disabled={!file || busy}>
                  {busy ? "Reading..." : "Preview"}
                </button>
              ) : (
                <button
                  type="button"
                  className={modalStyles.saveButton}
                  onClick={handleCommit}
                  disabled={busy || importCount === 0}
                >
                  {busy ? "Importing..." : `Import ${importCount} employee${importCount === 1 ? "" : "s"}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeImportModal;
