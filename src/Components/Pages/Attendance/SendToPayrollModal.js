// Confirmation before the month's LOP is written to the payroll inputs.
import React from "react";
import { Send } from "lucide-react";
import styles from "./MonthlySummaryContent.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import KeyValue from "../../../ui/KeyValue";
import Alert from "../../../ui/Alert";
import { fmtDays } from "./attendanceCalendarUtils";
import { monthLabel } from "./monthlySummaryUtils";

const SendToPayrollModal = ({ open, busy, count, groupName, month, totalLop, notProcessed, onConfirm, onClose }) => (
  <Modal
    open={open}
    onClose={() => !busy && onClose()}
    closeOnOverlay={!busy}
    closeOnEsc={!busy}
    title="Send to payroll"
    subtitle={`${groupName || "This group"} · ${monthLabel(month)}`}
    footer={
      <>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="primary" iconLeft={Send} loading={busy} onClick={onConfirm}>
          {busy ? "Sending..." : "Yes, send to payroll"}
        </Button>
      </>
    }
  >
    <div className={styles.modalBody}>
      <KeyValue
        items={[
          { label: "Employees", value: count },
          { label: "Total LOP", value: `${fmtDays(totalLop)} day(s)` },
        ]}
      />
      <p className={styles.modalText}>
        This replaces LOP, present and paid-leave days in each employee's monthly input for the month (overtime and other
        items are kept) and re-writes this month's leave debits (leave marked in attendance and sandwiched offs). Late
        marks and permissions are Loss of Pay, not leave debits.
      </p>
      {notProcessed > 0 && (
        <Alert tone="warning">
          {notProcessed} employee(s) in the group are not processed and will not be sent.
        </Alert>
      )}
    </div>
  </Modal>
);

export default SendToPayrollModal;
