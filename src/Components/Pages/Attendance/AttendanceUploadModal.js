// Attendance uploads: choose kind + month -> template -> upload -> preview
// (match badges, per-row decisions for ambiguous/unmatched rows, skip) ->
// commit -> result. Nothing is written until commit.
import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import styles from "./AttendanceUploadModal.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import AttendanceUploadSetup from "./AttendanceUploadSetup";
import AttendanceUploadPreview from "./AttendanceUploadPreview";
import AttendanceUploadResult from "./AttendanceUploadResult";
import { AUTO_MATCHED, KINDS, identity, rowState } from "./attendanceUploadUtils";
import { attendanceApiService } from "../../../services/attendanceApiService";
import { employeeApiService } from "../../../services/employeeApiService";

const AttendanceUploadModal = ({ defaultMonth, onClose, onCommitted }) => {
  const [kind, setKind] = useState("daily");
  const [month, setMonth] = useState(defaultMonth);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    employeeApiService.getEmployees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const resetPreview = () => {
    setPreview(null);
    setDecisions({});
    setError("");
  };

  const downloadTemplate = async () => {
    setError("");
    try {
      await attendanceApiService.downloadImportTemplate(kind, month);
    } catch (err) {
      setError(err.message || "Could not download the template.");
    }
  };

  const runPreview = async () => {
    if (!file || !month) return;
    setBusy(true);
    setError("");
    try {
      setPreview(await attendanceApiService.previewImport(kind, file, month));
      setDecisions({});
      setIssuesOnly(false);
    } catch (err) {
      setError(err.message || "Could not read the file.");
    } finally {
      setBusy(false);
    }
  };

  // A daily file repeats the same person on many rows: a choice made on one
  // row is applied to the other undecided rows with the same ID and name.
  const setDecision = (row) => (d) =>
    setDecisions((prev) => {
      const next = { ...prev };
      if (!d) {
        delete next[row.rowNumber];
        return next;
      }
      next[row.rowNumber] = d;
      if (preview.kind === "DAILY" && d.employeeId) {
        preview.rows.forEach((other) => {
          if (other.rowNumber !== row.rowNumber && !next[other.rowNumber] &&
              !AUTO_MATCHED.includes(other.matchStatus) && identity(other) === identity(row)) {
            next[other.rowNumber] = d;
          }
        });
      }
      return next;
    });

  const counts = useMemo(() => {
    const c = { ready: 0, review: 0, blocked: 0, skipped: 0 };
    if (preview) preview.rows.forEach((r) => (c[rowState(r, decisions[r.rowNumber])] += 1));
    return c;
  }, [preview, decisions]);

  const visibleRows = useMemo(() => {
    if (!preview) return [];
    if (!issuesOnly) return preview.rows;
    return preview.rows.filter((r) => rowState(r, decisions[r.rowNumber]) !== "ready" || r.warnings.length > 0);
  }, [preview, decisions, issuesOnly]);

  const commit = async () => {
    setBusy(true);
    setError("");
    try {
      const payload = Object.entries(decisions).map(([rowNumber, d]) =>
        d.skip ? { rowNumber: Number(rowNumber), skip: true } : { rowNumber: Number(rowNumber), employeeId: d.employeeId }
      );
      const res = await attendanceApiService.commitImport(kind, preview.batchId, payload);
      setResult(res);
      if (onCommitted) onCommitted(res);
    } catch (err) {
      setError(err.message || "Commit failed - nothing was saved.");
    } finally {
      setBusy(false);
    }
  };

  const kindInfo = KINDS.find((k) => k.value === kind);
  const close = () => !busy && onClose();
  const footer = result ? (
    <Button variant="primary" onClick={onClose}>Done</Button>
  ) : (
    <>
      {preview && <Button variant="ghost" iconLeft={ArrowLeft} onClick={resetPreview} disabled={busy} className={styles.back}>Back</Button>}
      <Button onClick={close} disabled={busy}>Cancel</Button>
      {!preview ? (
        <Button variant="primary" onClick={runPreview} loading={busy} disabled={!file || !month}>
          {busy ? "Reading..." : "Preview"}
        </Button>
      ) : (
        <Button variant="primary" onClick={commit} loading={busy} disabled={counts.ready === 0}>
          {busy ? "Saving..." : `Commit ${counts.ready} row${counts.ready === 1 ? "" : "s"}`}
        </Button>
      )}
    </>
  );

  return (
    <Modal open onClose={close} closeOnOverlay={!busy} closeOnEsc={!busy} size={preview && !result ? "xl" : "lg"}
      title="Upload attendance" subtitle={result ? "Saved" : preview ? "Step 2 of 2 · Review and commit" : "Step 1 of 2 · Choose the file"}
      footer={footer}>
      {error && <Alert tone="danger" className={styles.errorAlert}>{error}</Alert>}
      {result ? (
        <AttendanceUploadResult result={result} />
      ) : preview ? (
        <AttendanceUploadPreview preview={preview} kindLabel={kindInfo.label} decisions={decisions} setDecision={setDecision}
          counts={counts} issuesOnly={issuesOnly} onIssuesOnly={setIssuesOnly} visibleRows={visibleRows} employees={employees} />
      ) : (
        <AttendanceUploadSetup kind={kind} onKind={(k) => { setKind(k); resetPreview(); }} month={month}
          onMonth={(m) => { setMonth(m); resetPreview(); }} file={file}
          onFile={(f) => { setFile(f || null); resetPreview(); }} onTemplate={downloadTemplate} />
      )}
    </Modal>
  );
};

export default AttendanceUploadModal;
