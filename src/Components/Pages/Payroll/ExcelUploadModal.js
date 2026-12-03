// Two-step Excel upload for a payroll run ("variable-inputs" or "final-sheet"):
// 1) download the pre-filled template, choose a file, upload for a server-side preview;
// 2) review the parsed rows (UploadPreviewTable), then commit.
import React, { useState } from "react";
import { Alert, Button, Modal, useToast } from "../../../ui";
import { cx } from "../../../ui/utils";
import FileDropZone from "./FileDropZone";
import UploadPreviewTable from "./UploadPreviewTable";
import ImportFormatGuide from "../../Shared/ImportFormatGuide";
import { FINAL_SHEET_FORMAT, VARIABLE_INPUTS_FORMAT } from "../../Shared/importFormats";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import styles from "./RunExcelUpload.module.css";

const MODE_LABELS = {
  "variable-inputs": "Variable Inputs",
  "final-sheet": "Final Payroll Sheet",
};

const ExcelUploadModal = ({ runId, mode, onClose, onCommitted }) => {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const label = MODE_LABELS[mode] || "Excel";

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    setError("");
    try {
      if (mode === "final-sheet") {
        await payrollRunApiService.downloadFinalSheetTemplate(runId);
      } else {
        await payrollRunApiService.downloadVariableInputsTemplate(runId);
      }
    } catch (err) {
      setError(err.message || "Failed to download template.");
    } finally {
      setDownloading(false);
    }
  };

  const handleFileSelected = (selected) => {
    setFile(selected || null);
    setPreview(null);
    setError("");
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const result =
        mode === "final-sheet"
          ? await payrollRunApiService.uploadFinalSheet(runId, file)
          : await payrollRunApiService.uploadVariableInputs(runId, file);
      setPreview(result);
    } catch (err) {
      setError(err.message || "Failed to parse the uploaded file.");
    } finally {
      setUploading(false);
    }
  };

  const handleCommit = async () => {
    if (!preview) return;
    setCommitting(true);
    setError("");
    try {
      if (mode === "final-sheet") {
        await payrollRunApiService.commitFinalSheet(runId, preview.batch_id);
      } else {
        await payrollRunApiService.commitVariableInputs(runId, preview.batch_id);
      }
      toast.success(`${label} applied to run #${runId}.`);
      onCommitted();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to commit the upload.");
    } finally {
      setCommitting(false);
    }
  };

  const handleBackToStep1 = () => {
    setPreview(null);
    setError("");
  };

  const canCommit = preview && preview.summary.error_count === 0 && !committing;

  const footer = (
    <>
      {preview && (
        <Button onClick={handleBackToStep1} className={styles.backButton}>
          Back
        </Button>
      )}
      <Button onClick={onClose}>Cancel</Button>
      {!preview ? (
        <Button variant="primary" onClick={handleUpload} loading={uploading} disabled={!file}>
          Upload &amp; preview
        </Button>
      ) : (
        <Button variant="primary" onClick={handleCommit} loading={committing} disabled={!canCommit}>
          Confirm &amp; apply
        </Button>
      )}
    </>
  );

  return (
    <Modal
      open
      onClose={onClose}
      size={preview ? "xl" : "md"}
      title={`Upload ${label.toLowerCase()} (Excel)`}
      subtitle={`Run #${runId}`}
      footer={footer}
    >
      <div className={styles.stack}>
        <ol className={styles.steps} aria-label="Upload steps">
          <li className={cx(styles.step, !preview && styles.stepCurrent)} aria-current={!preview ? "step" : undefined}>
            <span className={styles.stepNumber}>1</span> Upload file
          </li>
          <li className={cx(styles.step, preview && styles.stepCurrent)} aria-current={preview ? "step" : undefined}>
            <span className={styles.stepNumber}>2</span> Review and apply
          </li>
        </ol>

        {error && <Alert tone="danger">{error}</Alert>}

        {!preview ? (
          <>
            <p className={styles.hint}>Start from the template; it is pre-filled with this run's employees.</p>
            <ImportFormatGuide spec={mode === "final-sheet" ? FINAL_SHEET_FORMAT : VARIABLE_INPUTS_FORMAT}
              onTemplate={handleDownloadTemplate} templateBusy={downloading} />
            <FileDropZone file={file} onFile={handleFileSelected} prompt="Drag & drop the filled-in .xlsx here, or click to choose a file" />
          </>
        ) : (
          <>
            {preview.summary.error_count > 0 && (
              <Alert tone="danger" title="Fix the errors before applying">
                Correct the highlighted rows in the workbook, go back and upload it again.
              </Alert>
            )}
            <UploadPreviewTable preview={preview} />
          </>
        )}
      </div>
    </Modal>
  );
};

export default ExcelUploadModal;
