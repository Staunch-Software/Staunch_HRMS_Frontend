// Previously generated bank disbursement batches for a payroll run, each with
// a Download button. Batches are persisted, so re-downloading an older version
// returns exactly what was produced for it. ICICI-format batches also get the
// API flow (IciciSubmitSection): "Submit to ICICI" (disabled with the reason when
// credentials are not configured) -> OTP -> submit, then "Check status".
import React, { useState } from "react";
import { Download, FileText } from "lucide-react";
import { Badge, Button, EmptyState, KeyValue, StatusPill, formatDate, formatNumber, formatTime, useToast } from "../../../ui";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import { money } from "./runFormat";
import IciciSubmitSection from "./PayBatch/IciciSubmitSection";
import styles from "./BankFileHistoryPanel.module.css";

const ICICI_FORMAT_KEY = "icici_bulk_salary_txt_v1";

const formatDateTime = (value) => (value ? `${formatDate(value)}, ${formatTime(value)}` : "-");

const BankFileHistoryPanel = ({ batches, runId, iciciConfigStatus, onBatchUpdated }) => {
  const toast = useToast();
  const [downloadingId, setDownloadingId] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [otpByBatch, setOtpByBatch] = useState({});
  const [submitErrorByBatch, setSubmitErrorByBatch] = useState({});
  const [submitMessageByBatch, setSubmitMessageByBatch] = useState({});
  const [checkingStatusId, setCheckingStatusId] = useState(null);
  const [statusByBatch, setStatusByBatch] = useState({});
  const [statusErrorByBatch, setStatusErrorByBatch] = useState({});

  if (!batches || batches.length === 0) {
    return <EmptyState compact icon={FileText} title="No bank files yet" text="Generate one above for this run." />;
  }

  const handleDownload = async (batch) => {
    setDownloadingId(batch.id);
    try {
      await payrollRunApiService.downloadDisbursementBatch(batch.id, batch.fileName);
    } catch (err) {
      toast.error(err.message || "Download failed.", "Could not download");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSubmit = async (batch) => {
    setSubmittingId(batch.id);
    setSubmitErrorByBatch((prev) => ({ ...prev, [batch.id]: null }));
    try {
      const otp = otpByBatch[batch.id];
      const result = await payrollRunApiService.submitDisbursementBatchToICICI(runId, batch.id, otp);
      setSubmitMessageByBatch((prev) => ({ ...prev, [batch.id]: result.message }));
      if (!result.otpRequested) {
        // Bulk payment call completed - clear the OTP field.
        setOtpByBatch((prev) => ({ ...prev, [batch.id]: "" }));
      }
      // Refresh either way: the OTP step sets icici_otp_pending (OTP input appears),
      // the final step sets icici_file_sequence_num (Check Status appears).
      if (onBatchUpdated) onBatchUpdated();
    } catch (err) {
      setSubmitErrorByBatch((prev) => ({ ...prev, [batch.id]: err.message || "Submission to ICICI failed." }));
    } finally {
      setSubmittingId(null);
    }
  };

  const handleCheckStatus = async (batch) => {
    setCheckingStatusId(batch.id);
    setStatusErrorByBatch((prev) => ({ ...prev, [batch.id]: null }));
    try {
      const result = await payrollRunApiService.getDisbursementBatchICICIStatus(runId, batch.id);
      setStatusByBatch((prev) => ({ ...prev, [batch.id]: result }));
    } catch (err) {
      setStatusErrorByBatch((prev) => ({ ...prev, [batch.id]: err.message || "Status check failed." }));
    } finally {
      setCheckingStatusId(null);
    }
  };

  const iciciDisabledReason = !iciciConfigStatus
    ? "Checking ICICI configuration..."
    : !iciciConfigStatus.configured
    ? `ICICI API credentials not configured - missing: ${(iciciConfigStatus.missingFields || []).join(", ")}. ` +
      "Obtain these from your ICICI relationship manager and set them in backend/.env."
    : null;

  return (
    <ul className={styles.list}>
      {batches.map((batch) => (
        <li key={batch.id} className={styles.batch}>
          <div className={styles.batchHead}>
            <Badge tone="primary" size="sm">
              v{batch.version}
            </Badge>
            <span className={styles.fileName} title={batch.fileName}>
              {batch.fileName}
            </span>
            <StatusPill status={batch.status} size="sm" />
            <Button
              size="sm"
              iconLeft={Download}
              className={styles.download}
              loading={downloadingId === batch.id}
              onClick={() => handleDownload(batch)}
            >
              Download
            </Button>
          </div>
          <KeyValue
            columns={4}
            className={styles.meta}
            items={[
              { label: "Format", value: <code className={styles.code}>{batch.formatKey}</code> },
              { label: "Generated", value: formatDateTime(batch.generatedAt) },
              { label: "Employees", value: formatNumber(batch.totalEmployeeCount) },
              { label: "Total amount", value: money(batch.totalAmount) },
            ]}
          />
          {batch.formatKey === ICICI_FORMAT_KEY && (
            <IciciSubmitSection
              batch={batch}
              disabledReason={iciciDisabledReason}
              otp={otpByBatch[batch.id]}
              onOtpChange={(value) => setOtpByBatch((prev) => ({ ...prev, [batch.id]: value }))}
              submitting={submittingId === batch.id}
              onSubmit={() => handleSubmit(batch)}
              message={submitMessageByBatch[batch.id]}
              submitError={submitErrorByBatch[batch.id]}
              checking={checkingStatusId === batch.id}
              onCheckStatus={() => handleCheckStatus(batch)}
              status={statusByBatch[batch.id]}
              statusError={statusErrorByBatch[batch.id]}
            />
          )}
        </li>
      ))}
    </ul>
  );
};

export default BankFileHistoryPanel;
