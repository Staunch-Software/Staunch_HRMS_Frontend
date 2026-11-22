// Parsed-row preview returned by an Excel upload endpoint
// ({ batch_id, rows: [{ row_number, data, errors, warnings }], summary }).
// Error rows are marked red with their messages, warning rows amber.
import React from "react";
import { Badge, DataTable, formatNumber } from "../../../ui";
import styles from "./RunExcelUpload.module.css";

const plural = (n, word) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;

const cellText = (value) =>
  value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);

const UploadPreviewTable = ({ preview }) => {
  if (!preview) return null;
  const { rows, summary } = preview;
  const dataColumns = rows.length > 0 ? Object.keys(rows[0].data) : [];

  const columns = [
    { key: "row_number", header: "Row", align: "right" },
    ...dataColumns.map((col) => ({ key: `data.${col}`, header: col, render: (row) => cellText(row.data[col]) })),
    {
      key: "issues",
      header: "Issues",
      minWidth: 220,
      render: (row) => (
        <div className={styles.issues}>
          {(row.errors || []).map((msg, i) => (
            <span key={`err-${i}`} className={styles.errorText}>
              {msg}
            </span>
          ))}
          {(row.warnings || []).map((msg, i) => (
            <span key={`warn-${i}`} className={styles.warningText}>
              {msg}
            </span>
          ))}
        </div>
      ),
    },
  ];

  const rowClassName = (row) =>
    row.errors && row.errors.length > 0 ? styles.errorRow : row.warnings && row.warnings.length > 0 ? styles.warningRow : undefined;

  return (
    <div className={styles.preview}>
      <div className={styles.summary}>
        <Badge size="sm">{plural(summary.total_rows, "row")}</Badge>
        <Badge size="sm" tone={summary.error_count ? "danger" : "success"}>
          {plural(summary.error_count, "error")}
        </Badge>
        <Badge size="sm" tone={summary.warning_count ? "warning" : "neutral"}>
          {plural(summary.warning_count, "warning")}
        </Badge>
      </div>
      <div className={styles.tableFrame}>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="row_number"
          dense
          maxHeight={420}
          rowClassName={rowClassName}
          caption="Parsed rows"
          emptyState={{ title: "No rows found in the file" }}
        />
      </div>
    </div>
  );
};

export default UploadPreviewTable;
