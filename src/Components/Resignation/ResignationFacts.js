import React from "react";
import styles from "./Resignation.module.css";
import { KeyValue, formatDate } from "../../ui";
import { RequestStatusPill, StepPill } from "./ResignationPills";
import { formatDateTime } from "../../services/resignationApiService";

const decision = (step) => (
  <span className={styles.stack}>
    <StepPill status={step.status} size="sm" />
    {step.actor_name && step.status !== "PENDING" && step.status !== "SKIPPED" && (
      <span className={styles.muted}>
        {step.actor_name}{step.acted_at ? ` · ${formatDateTime(step.acted_at)}` : ""}
      </span>
    )}
    {step.remarks && <span className={styles.muted}>&ldquo;{step.remarks}&rdquo;</span>}
  </span>
);

const noticeText = (r) => {
  if (r.notice_period_days === null || r.notice_period_days === undefined) return "";
  const range = r.notice_start_date && r.notice_end_date ? ` (${formatDate(r.notice_start_date)} to ${formatDate(r.notice_end_date)})` : "";
  return `${r.notice_period_days} day${r.notice_period_days === 1 ? "" : "s"}${range}`;
};

// Key facts of one resignation request (shared by the employee, manager and HR screens).
const ResignationFacts = ({ resignation: r, columns = 2 }) => {
  const settlement = r.final_settlement;
  return (
    <KeyValue
      columns={columns}
      items={[
        { label: "Request no.", value: r.request_no },
        { label: "Status", value: <RequestStatusPill status={r.status} label={r.status_label} /> },
        { label: "Submitted on", value: formatDate(r.submitted_at) },
        { label: "Resignation date", value: formatDate(r.resignation_date) },
        { label: "Proposed last working day", value: formatDate(r.proposed_last_working_day) },
        { label: "Confirmed last working day", value: r.confirmed_last_working_day ? formatDate(r.confirmed_last_working_day) : "" },
        { label: "Manager approval", value: decision(r.manager) },
        { label: "HR approval", value: decision(r.hr) },
        { label: "Notice period", value: noticeText(r), span: columns > 1 ? 2 : undefined },
        ...(settlement ? [{ label: "Final settlement", value: settlement.status_label }] : []),
      ]}
    />
  );
};

export default ResignationFacts;
