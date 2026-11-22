// Preview step of the employee master import: summary tiles and per-row action / issues.
import React, { useMemo, useState } from "react";
import { FileSearch } from "lucide-react";
import Badge from "../../../ui/Badge";
import Checkbox from "../../../ui/Checkbox";
import DataTable from "../../../ui/DataTable";
import { cx } from "../../../ui/utils";
import styles from "./EmployeeImportModal.module.css";

const ACTIONS = {
  new: { label: "New", tone: "success" },
  update: { label: "Update", tone: "info" },
  unchanged: { label: "Unchanged", tone: "neutral" },
  skipped: { label: "Skipped", tone: "warning" },
};

const SUMMARY_ITEMS = [
  ["new", "New"],
  ["updated", "Updated"],
  ["unchanged", "Unchanged"],
  ["skipped_no_id", "Skipped (no ID)"],
  ["conflicts", "Conflicts"],
  ["warnings", "Rows with warnings"],
];

const rowHasIssues = (row) => row.action === "skipped" || row.issues.some((issue) => issue.level !== "info");

const COLUMNS = [
  { key: "employee_code", header: "Employee ID", sortable: true, render: (row) => row.employee_code || "-" },
  { key: "name", header: "Name", sortable: true, render: (row) => row.name || "-" },
  {
    key: "source",
    header: "Source",
    render: (row) => (
      <span className={styles.muted}>
        {row.source_sheet} (row {row.source_row})
      </span>
    ),
  },
  {
    key: "action",
    header: "Action",
    sortable: true,
    render: (row) => (
      <>
        <Badge tone={ACTIONS[row.action]?.tone || "neutral"} size="sm">
          {ACTIONS[row.action]?.label || row.action}
        </Badge>
        {row.changed_fields.length > 0 && <div className={styles.changed}>{row.changed_fields.join(", ")}</div>}
      </>
    ),
  },
  { key: "status", header: "Status", render: (row) => row.status || "-" },
  {
    key: "issues",
    header: "Issues",
    minWidth: 220,
    render: (row) =>
      row.issues.length === 0
        ? "-"
        : row.issues.map((issue, index) => (
            <div key={index} className={cx(styles.issue, styles[issue.level])}>
              {issue.message}
            </div>
          )),
  },
];

const EmployeeImportPreview = ({ preview }) => {
  const [issuesOnly, setIssuesOnly] = useState(false);
  const { summary } = preview;
  const rows = useMemo(() => (issuesOnly ? preview.rows.filter(rowHasIssues) : preview.rows), [preview, issuesOnly]);

  return (
    <div className={styles.stack}>
      <div className={styles.summaryGrid}>
        {SUMMARY_ITEMS.map(([key, label]) => (
          <div key={key} className={styles.summaryItem}>
            <span className={styles.summaryValue}>{summary[key]}</span>
            <span className={styles.summaryLabel}>{label}</span>
          </div>
        ))}
      </div>
      <p className={styles.hint}>
        {summary.inactive} relieved employee(s) will be imported as Inactive. New records to create:{" "}
        {summary.new_departments} department(s), {summary.new_designations} designation(s),{" "}
        {summary.new_work_locations} work location(s); {summary.bank_accounts} bank account(s) to add or update.
        Sheets read: {summary.sheets_used.join(", ")}.
      </p>
      <Checkbox label="Show only rows with issues" checked={issuesOnly} onChange={(e) => setIssuesOnly(e.target.checked)} />
      <div className={styles.tableFrame}>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => `${row.source_sheet}-${row.source_row}`}
          dense
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          rowClassName={(row) => (rowHasIssues(row) ? styles.issueRow : undefined)}
          emptyState={{ icon: FileSearch, title: "No rows to show" }}
          caption="Import preview"
        />
      </div>
    </div>
  );
};

export default EmployeeImportPreview;
