import React from "react";
import { Button, KeyValue, Modal, formatNumber } from "../../../../ui";
import { money, periodLabel } from "../runFormat";
import styles from "../PayrollRunDetailPage.module.css";

const ApproveRunModal = ({ run, open, busy, onClose, onConfirm, warningCount }) => (
  <Modal
    open={open}
    onClose={busy ? undefined : onClose}
    size="sm"
    title="Approve payroll run"
    subtitle={`Run #${run.id} · ${periodLabel(run.periodStart, run.periodEnd)}`}
    footer={
      <>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" loading={busy} onClick={onConfirm}>
          Approve run
        </Button>
      </>
    }
  >
    <p className={styles.modalText}>
      Approving locks these figures. The bank file can then be generated from Payroll Batch.
    </p>
    <KeyValue
      layout="inline"
      items={[
        { label: "Employees", value: formatNumber(run.employeeCount) },
        { label: "Gross", value: money(run.totalGross) },
        { label: "Net pay", value: money(run.totalNet) },
        warningCount ? { label: "Shared bank accounts", value: `${warningCount} warning(s)` } : null,
      ]}
    />
  </Modal>
);

export default ApproveRunModal;
