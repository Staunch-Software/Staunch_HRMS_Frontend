// Step 2 of the upload: match summary and per-row decisions before commit.
import React from "react";
import styles from "./AttendanceUploadModal.module.css";
import DataTable from "../../../ui/DataTable";
import Alert from "../../../ui/Alert";
import Checkbox from "../../../ui/Checkbox";
import { cx } from "../../../ui/utils";
import { DataCell, EmployeeCell, IssuesCell, MatchCell } from "./AttendanceUploadCells";
import { rowState } from "./attendanceUploadUtils";

const AttendanceUploadPreview = ({ preview, kindLabel, decisions, setDecision, counts, issuesOnly, onIssuesOnly, visibleRows, employees }) => {
  const s = preview.summary;
  const tiles = [
    [s.total, "Rows"],
    [s.matchedById, "Matched by ID"],
    [s.matchedByName, "Matched by name"],
    [s.ambiguous, "Ambiguous"],
    [s.unmatched, "Unmatched"],
    [s.errors, "Rows with errors"],
    [s.warnings, "Rows with warnings"],
  ];
  const dataHeader = preview.kind === "DAILY" ? "Correction" : preview.kind === "MUSTER" ? "Day codes" : "Days";

  const columns = [
    { key: "rowNumber", header: "Row", align: "right", width: 56 },
    {
      key: "excel",
      header: "Excel name / ID",
      minWidth: 150,
      render: (r) => (
        <>
          {r.excelName || <span className={styles.muted}>(no name)</span>}
          {r.excelId && <div className={styles.muted}>{r.excelId}</div>}
        </>
      ),
    },
    { key: "match", header: "Match", render: (r) => <MatchCell row={r} decision={decisions[r.rowNumber]} /> },
    {
      key: "employee",
      header: "Employee",
      minWidth: 240,
      render: (r) => (
        <EmployeeCell row={r} decision={decisions[r.rowNumber]} setDecision={setDecision(r)} employees={employees} />
      ),
    },
    { key: "data", header: dataHeader, minWidth: 200, render: (r) => <DataCell kind={preview.kind} data={r.data} /> },
    { key: "issues", header: "Issues", minWidth: 180, render: (r) => <IssuesCell row={r} decision={decisions[r.rowNumber]} /> },
    {
      key: "skip",
      header: "Skip",
      render: (r) => (
        <Checkbox
          label="Skip"
          checked={!!decisions[r.rowNumber]?.skip}
          onChange={(e) => setDecision(r)(e.target.checked ? { skip: true } : null)}
        />
      ),
    },
  ];

  return (
    <div className={styles.stack}>
      <p className={styles.hint}>
        {kindLabel} for <strong>{preview.month}</strong> from sheet "{preview.sheet}".
        {s.blankRows > 0 ? ` ${s.blankRows} row(s) without data were ignored.` : ""}
      </p>
      <div className={styles.summaryGrid}>
        {tiles.map(([value, label]) => (
          <div key={label} className={styles.summaryItem}>
            <span className={styles.summaryValue}>{value}</span>
            <span className={styles.summaryLabel}>{label}</span>
          </div>
        ))}
      </div>
      {preview.warnings.length > 0 && (
        <Alert tone="warning" title="Check the file">
          {preview.warnings.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </Alert>
      )}
      <div className={styles.summaryBar}>
        <span>
          Ready <strong>{counts.ready}</strong> · Needs a decision <strong>{counts.review}</strong> · With errors{" "}
          <strong>{counts.blocked}</strong> · Skipped {counts.skipped}
        </span>
        <Checkbox label="Only rows needing attention" checked={issuesOnly} onChange={(e) => onIssuesOnly(e.target.checked)} />
      </div>
      <div className={styles.tableFrame}>
        <DataTable
          columns={columns}
          rows={visibleRows}
          rowKey="rowNumber"
          dense
          maxHeight="46vh"
          emptyState={{ title: "No rows to show" }}
          rowClassName={(r) => {
            const state = rowState(r, decisions[r.rowNumber]);
            return cx(state === "skipped" && styles.skipped, state === "blocked" && styles.blockedRow);
          }}
          caption="Upload preview rows"
        />
      </div>
    </div>
  );
};

export default AttendanceUploadPreview;
