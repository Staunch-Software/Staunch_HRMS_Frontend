import React from "react";
import { Landmark, RefreshCw, Send } from "lucide-react";
import { Alert, Button, TextInput } from "../../../../ui";
import styles from "../BankFileHistoryPanel.module.css";

const IciciStatus = ({ status }) => (
  <div className={styles.statusBlock}>
    <p className={styles.statusLine}>
      File status: <strong>{status.fileStatusCode}</strong>
      {status.fileStatusDescription ? ` - ${status.fileStatusDescription}` : ""}
    </p>
    {status.transactions.length > 0 && (
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Credit A/c</th>
              <th>IFSC</th>
              <th className={styles.num}>Amount</th>
              <th>Host status</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {status.transactions.map((txn, idx) => (
              <tr key={idx}>
                <td>{txn.creditAccountNumber || txn.raw}</td>
                <td>{txn.ifscCode}</td>
                <td className={styles.num}>{txn.totalAmount}</td>
                <td>{txn.hostResponseMessage || txn.transactionStatus}</td>
                <td>{txn.transactionRemarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const IciciSubmitSection = ({
  batch,
  disabledReason,
  otp,
  onOtpChange,
  submitting,
  onSubmit,
  message,
  submitError,
  checking,
  onCheckStatus,
  status,
  statusError,
}) => {
  const isSubmitted = Boolean(batch.iciciFileSequenceNum);
  return (
    <div className={styles.icici}>
      <div className={styles.iciciHead}>
        <Landmark aria-hidden="true" />
        ICICI bulk payment API
      </div>
      {!isSubmitted && (
        <div className={styles.iciciRow}>
          {batch.iciciOtpPending && (
            <div className={styles.otpField}>
              <TextInput
                size="sm"
                placeholder="Enter OTP"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label={`OTP for ${batch.fileName}`}
                value={otp || ""}
                onChange={(e) => onOtpChange(e.target.value)}
              />
            </div>
          )}
          <Button
            size="sm"
            variant="primary"
            iconLeft={Send}
            onClick={onSubmit}
            loading={submitting}
            disabled={Boolean(disabledReason)}
            title={disabledReason || undefined}
          >
            {batch.iciciOtpPending ? "Confirm OTP & submit" : "Submit to ICICI (API)"}
          </Button>
        </div>
      )}
      {!isSubmitted && disabledReason && <p className={styles.hint}>{disabledReason}</p>}
      {message && <Alert tone="info">{message}</Alert>}
      {submitError && <Alert tone="danger">{submitError}</Alert>}

      {isSubmitted && (
        <div className={styles.iciciRow}>
          <span className={styles.sequence}>
            File sequence no. <strong>{batch.iciciFileSequenceNum}</strong>
          </span>
          <Button size="sm" iconLeft={RefreshCw} onClick={onCheckStatus} loading={checking}>
            Check status
          </Button>
        </div>
      )}
      {statusError && <Alert tone="danger">{statusError}</Alert>}
      {status && <IciciStatus status={status} />}
    </div>
  );
};

export default IciciSubmitSection;
