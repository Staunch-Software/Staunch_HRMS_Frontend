import React from "react";
import styles from "./Portal.module.css";
import { StatusPill } from "../../ui/Badge";
import { STATUS_LABELS } from "../../services/leaveApiService";

export const isPending = (row) => row.status === "PENDING_MANAGER" || row.status === "PENDING_HR";

export const StatusBadge = ({ status, size = "sm" }) => (
  <StatusPill status={status} label={STATUS_LABELS[status] || status} size={size} />
);

// Manager / HR comments shown under a request.
export const Decisions = ({ row }) => (
  <>
    {row.manager_comment && (
      <span className={styles.quote}>
        Manager ({row.manager_action_by}): "{row.manager_comment}"
      </span>
    )}
    {row.hr_comment && (
      <span className={styles.quote}>
        HR ({row.hr_action_by}): "{row.hr_comment}"
      </span>
    )}
    {row.cancel_comment && <span className={styles.quote}>Cancelled: "{row.cancel_comment}"</span>}
  </>
);

// Status pill, workflow step and comments in one table cell.
export const RequestStatusCell = ({ row }) => (
  <span className={styles.stack}>
    <StatusBadge status={row.status} />
    {row.step && <span className={styles.muted}>{row.step}</span>}
    <Decisions row={row} />
  </span>
);
