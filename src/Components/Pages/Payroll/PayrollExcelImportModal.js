// Monthly payroll workbook import: month + file -> preview grouped by sheet
// (pay group) with match badges -> HR resolves Ambiguous/Unmatched rows (or
// corrects a name match, or skips a row) -> commit -> summary with links to
// the Draft runs created per pay group.
import React, { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Alert, Badge, Button, Checkbox, FormField, Modal, TextInput } from "../../../ui";
import { payGroupApiService } from "../../../services/payGroupApiService";
import { employeeApiService } from "../../../services/employeeApiService";
import FileDropZone from "./FileDropZone";
import ImportSheet, { rowKey } from "./PayrollImport/ImportSheet";
import ImportResult from "./PayrollImport/ImportResult";
import ImportFormatGuide from "../../Shared/ImportFormatGuide";
import { PAYROLL_WORKBOOK_FORMAT } from "../../Shared/importFormats";
import { NEEDS_REVIEW, STATUS_TONE } from "./PayrollImport/ImportPreviewRow";
import styles from "./PayrollExcelImportModal.module.css";

const previousMonth = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
};

const PayrollExcelImportModal = ({ onClose, onCommitted }) => {
  const [period, setPeriod] = useState(previousMonth());
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [reviewOnly, setReviewOnly] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    employeeApiService.getEmployees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const runPreview = async () => {
    if (!file || !period) {
      setError("Choose the payroll month and the workbook first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setPreview(await payGroupApiService.previewPayrollImport(file, period));
      setDecisions({});
    } catch (err) {
      setError(err.message || "Preview failed.");
    } finally {
      setBusy(false);
    }
  };

  const setDecision = (key) => (d) =>
    setDecisions((prev) => {
      const next = { ...prev };
      if (d) next[key] = d;
      else delete next[key];
      return next;
    });

  const counts = useMemo(() => {
    if (!preview) return null;
    let ready = 0;
    let review = 0;
    let skipped = 0;
    preview.sheets.forEach((s) =>
      s.rows.forEach((r) => {
        const d = decisions[rowKey(s.sheet, r)];
        if (d?.skip) skipped += 1;
        else if (d?.employeeId || !NEEDS_REVIEW.includes(r.match_status)) ready += 1;
        else review += 1;
      })
    );
    return { ready, review, skipped };
  }, [preview, decisions]);

  const commit = async () => {
    setBusy(true);
    setError("");
    try {
      const payload = [];
      preview.sheets.forEach((s) =>
        s.rows.forEach((r) => {
          const d = decisions[rowKey(s.sheet, r)];
          if (d?.skip) payload.push({ sheet: s.sheet, row_number: r.row_number, skip: true });
          else if (d?.employeeId) payload.push({ sheet: s.sheet, row_number: r.row_number, employee_id: d.employeeId });
        })
      );
      const res = await payGroupApiService.commitPayrollImport(preview.batch_id, payload);
      setResult(res);
      if (onCommitted) onCommitted(res);
    } catch (err) {
      setError(err.message || "Commit failed.");
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <>
      <Button onClick={onClose}>{result ? "Close" : "Cancel"}</Button>
      {preview && !result && (
        <Button variant="primary" onClick={commit} loading={busy} disabled={counts.ready === 0}>
          Commit {counts.ready} row(s)
        </Button>
      )}
    </>
  );

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="Import payroll Excel"
      subtitle="Match each row of the monthly workbook to an employee, then commit to create Draft runs per pay group."
      footer={footer}
      closeOnOverlay={!busy}
    >
      <div className={styles.stack}>
        {error && <Alert tone="danger">{error}</Alert>}

        {result ? (
          <ImportResult result={result} onClose={onClose} />
        ) : (
          <>
            {!preview && <ImportFormatGuide spec={PAYROLL_WORKBOOK_FORMAT} />}
            <div className={styles.controls}>
              <FormField label="Payroll month" className={styles.monthField}>
                <TextInput type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
              </FormField>
              <FormField label="Payroll workbook (.xlsx)" htmlFor="import-file" className={styles.fileField}>
                <FileDropZone
                  id="import-file"
                  compact
                  file={file}
                  onFile={(f) => {
                    setFile(f || null);
                    setPreview(null);
                  }}
                />
              </FormField>
              <Button variant={preview ? "secondary" : "primary"} iconLeft={Eye} onClick={runPreview} loading={busy && !preview} disabled={busy || !file}>
                Preview
              </Button>
            </div>

            {preview && (
              <>
                {preview.warnings.length > 0 && (
                  <Alert tone="warning" title="Workbook warnings">
                    <ul className={styles.alertList}>
                      {preview.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
                <div className={styles.summaryBar}>
                  <div className={styles.badges}>
                    {Object.keys(STATUS_TONE).map((status) => (
                      <Badge key={status} tone={STATUS_TONE[status]} size="sm">
                        {preview.summary.total[status]} {status === "MATCHED_BY_ID" ? "by ID" : status === "MATCHED_BY_NAME" ? "by name" : status.toLowerCase()}
                      </Badge>
                    ))}
                  </div>
                  <span className={styles.counts}>
                    Ready: <strong>{counts.ready}</strong> · Still needs review: <strong>{counts.review}</strong> (skipped on
                    commit) · Skipped: {counts.skipped}
                  </span>
                  <Checkbox label="Needs review only" checked={reviewOnly} onChange={(e) => setReviewOnly(e.target.checked)} />
                </div>
                {preview.sheets.map((s) => {
                  const rows = reviewOnly
                    ? s.rows.filter((r) => NEEDS_REVIEW.includes(r.match_status) || (r.notes || []).length > 0)
                    : s.rows;
                  if (reviewOnly && rows.length === 0) return null;
                  return (
                    <ImportSheet key={s.sheet} sheet={s} rows={rows} decisions={decisions} setDecision={setDecision} employees={employees} />
                  );
                })}
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default PayrollExcelImportModal;
