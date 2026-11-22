// Live day count / balance check under the Apply Leave form.
import React from "react";
import styles from "./PortalCards.module.css";
import { formatDate, formatDays } from "../../services/leaveApiService";

const KIND_LABELS = { WEEKLY_OFF: "Weekly off", HOLIDAY: "Holiday" };

const ApplyLeavePreview = ({ preview, shortage }) => {
  if (!preview) return null;
  if (preview.errors?.length) {
    return (
      <div className={styles.summary} role="status">
        <span className={styles.danger}>{preview.errors.join(" ")}</span>
      </div>
    );
  }
  const nonWork = preview.breakdown.filter((d) => d.kind !== "WORK");
  return (
    <div className={styles.summary} role="status">
      <strong>{formatDays(preview.days)} day(s) of leave</strong>
      {preview.tracks_balance && (
        <span>
          {" "}
          · Balance {formatDays(preview.balance)}, available after pending requests {formatDays(preview.available)}
        </span>
      )}
      {shortage && <div className={styles.danger}>Not enough balance for this request.</div>}
      {nonWork.length > 0 && (
        <ul className={styles.summaryList}>
          {nonWork.map((d) => (
            <li key={d.date} className={d.sandwiched ? styles.danger : undefined}>
              {formatDate(d.date)}: {d.holiday_name || KIND_LABELS[d.kind]}
              {d.sandwiched ? " - counted as leave (sandwich rule)" : " - not counted"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ApplyLeavePreview;
