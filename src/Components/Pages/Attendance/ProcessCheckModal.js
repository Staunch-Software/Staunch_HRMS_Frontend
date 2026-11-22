// Shown before Process when the month has days the sync has not fully covered
// or days still inside the late-upload hold.
import React from "react";
import { Play, RefreshCw } from "lucide-react";
import styles from "./MonthlySummaryContent.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { formatDate } from "../../../ui/format";
import { monthLabel } from "./monthlySummaryUtils";

const listDates = (dates) => {
  const shown = dates.slice(0, 10).map((d) => formatDate(d, "short")).join(", ");
  return dates.length > 10 ? `${shown} and ${dates.length - 10} more` : shown;
};

const ProcessCheckModal = ({ open, data, month, syncing, onSync, onProcess, onClose }) => {
  const uncovered = data?.uncoveredSyncDates || [];
  const unsettled = data?.unsettledFrom;
  return (
    <Modal
      open={open}
      onClose={() => !syncing && onClose()}
      closeOnOverlay={!syncing}
      closeOnEsc={!syncing}
      title="Process before attendance is complete?"
      subtitle={monthLabel(month)}
      footer={
        <>
          <Button onClick={onClose} disabled={syncing}>Cancel</Button>
          {uncovered.length > 0 && (
            <Button iconLeft={RefreshCw} loading={syncing} onClick={onSync}>
              {syncing ? "Syncing..." : "Sync missing days"}
            </Button>
          )}
          <Button variant="primary" iconLeft={Play} disabled={syncing} onClick={onProcess}>
            Process anyway
          </Button>
        </>
      }
    >
      <div className={styles.modalBody}>
        {uncovered.length > 0 && (
          <Alert tone="warning" title={`${uncovered.length} day(s) not fully synced from Matrix`}>
            {listDates(uncovered)}. Punches for these days may be missing, so employees could be marked absent.
          </Alert>
        )}
        {unsettled && (
          <Alert tone="warning" title="Recent days are not settled yet">
            Days from {formatDate(unsettled)} are inside the {data.lateUploadHoldDays}-day late-upload hold. A day with an
            IN punch but no OUT is counted as present for now; process again after the hold to apply the missing-punch
            rule.
          </Alert>
        )}
      </div>
    </Modal>
  );
};

export default ProcessCheckModal;
