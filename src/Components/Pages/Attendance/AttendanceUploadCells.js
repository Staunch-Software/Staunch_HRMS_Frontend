// Cells of the upload preview table: match badge, employee choice, data and issues.
import React, { useState } from "react";
import styles from "./AttendanceUploadModal.module.css";
import Badge from "../../../ui/Badge";
import Button from "../../../ui/Button";
import { formatDate } from "../../../ui/format";
import EmployeeSearchPicker from "./EmployeeSearchPicker";
import { AUTO_MATCHED, STATUS_LABEL, STATUS_TONE, num, pct } from "./attendanceUploadUtils";

export const MatchCell = ({ row, decision }) =>
  decision?.employeeId ? (
    <Badge tone="primary" size="sm" dot>Chosen by you</Badge>
  ) : (
    <Badge tone={STATUS_TONE[row.matchStatus] || "neutral"} size="sm" dot>
      {STATUS_LABEL[row.matchStatus]}
      {row.matchStatus === "MATCHED_BY_NAME" ? pct(row.score) : ""}
    </Badge>
  );

export const EmployeeCell = ({ row, decision, setDecision, employees }) => {
  const [editing, setEditing] = useState(false);
  const skipped = decision?.skip;
  const chosen = decision?.employeeId ? decision : null;
  const needsReview = !AUTO_MATCHED.includes(row.matchStatus);
  const showPicker = !skipped && !chosen && (needsReview || editing);
  const pick = (d) => {
    setDecision(d);
    setEditing(false);
  };

  return (
    <div className={styles.employeeCell}>
      {chosen && (
        <span className={styles.inline}>
          {chosen.label}
          <Button variant="link" size="sm" onClick={() => setDecision(null)}>Undo</Button>
        </span>
      )}
      {!chosen && row.employee && !editing && (
        <span className={styles.inline}>
          {row.employee.name} <span className={styles.muted}>({row.employee.code})</span>
          {!skipped && <Button variant="link" size="sm" onClick={() => setEditing(true)}>Change</Button>}
        </span>
      )}
      {showPicker && (
        <>
          {row.candidates.length > 0 && (
            <div className={styles.candidates}>
              {row.candidates.map((c) => (
                <button
                  type="button"
                  key={c.employeeId}
                  className={styles.chip}
                  title={c.status && c.status !== "Active" ? c.status : undefined}
                  onClick={() => pick({ employeeId: c.employeeId, label: `${c.name} (${c.employeeCode})` })}
                >
                  {c.name} ({c.employeeCode}){pct(c.score)}
                </button>
              ))}
            </div>
          )}
          <EmployeeSearchPicker employees={employees} onPick={pick} size="sm" />
        </>
      )}
    </div>
  );
};

export const DataCell = ({ kind, data }) => {
  if (kind === "DAILY") {
    return (
      <>
        {formatDate(data.date)} <strong>{data.in_time || "--:--"}</strong> to <strong>{data.out_time || "--:--"}</strong>
        {data.reason && <div className={styles.muted}>{data.reason}</div>}
      </>
    );
  }
  if (kind === "MUSTER") {
    const days = Object.entries(data.days || {});
    const counts = Object.entries(data.counts || {});
    return (
      <span title={days.map(([d, c]) => `${d}: ${c}`).join(", ")}>
        {counts.map(([code, n]) => `${code} ${n}`).join(" · ") || "-"}
        <div className={styles.muted}>{days.length} day(s) set</div>
      </span>
    );
  }
  return (
    <>
      Present <strong>{num(data.days_present)}</strong> · OT days {num(data.ot_days)} · OT hrs {num(data.ot_hours)} · LOP{" "}
      {num(data.lop_days)}
      {data.pay_group && <div className={styles.muted}>Pay group {data.pay_group}</div>}
    </>
  );
};

export const IssuesCell = ({ row, decision }) => {
  const parseErrors = row.errors.filter((e) => !row.employeeErrors.includes(e));
  const employeeErrors = decision?.employeeId ? [] : row.employeeErrors;
  return (
    <div className={styles.issues}>
      {[...parseErrors, ...employeeErrors].map((e, i) => (
        <div key={`e${i}`} className={styles.errorText}>{e}</div>
      ))}
      {row.warnings.map((w, i) => (
        <div key={`w${i}`} className={styles.warningText}>{w}</div>
      ))}
    </div>
  );
};
