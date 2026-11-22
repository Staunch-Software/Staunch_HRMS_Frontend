import React from "react";
import { Layers } from "lucide-react";
import { Badge } from "../../../../ui";
import ImportPreviewRow from "./ImportPreviewRow";
import styles from "../PayrollExcelImportModal.module.css";

export const rowKey = (sheet, row) => `${sheet}|${row.row_number}`;

const ImportSheet = ({ sheet, rows, decisions, setDecision, employees }) => (
  <section className={styles.sheet} aria-label={`Sheet ${sheet.sheet}`}>
    <header className={styles.sheetHeader}>
      <Layers className={styles.sheetIcon} aria-hidden="true" />
      <h3 className={styles.sheetTitle}>{sheet.sheet}</h3>
      <span className={styles.sheetMeta}>to {sheet.pay_group_name || sheet.pay_group_code}</span>
      <Badge size="sm">{sheet.rows.length} rows</Badge>
    </header>
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.num}>Row</th>
            <th>Excel name / ID</th>
            <th>Match</th>
            <th>Employee</th>
            <th className={styles.num}>Excel net</th>
            <th className={styles.num}>System net</th>
            <th>
              <span className="sr-only">Skip</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <ImportPreviewRow
              key={rowKey(sheet.sheet, r)}
              row={r}
              decision={decisions[rowKey(sheet.sheet, r)]}
              setDecision={setDecision(rowKey(sheet.sheet, r))}
              employees={employees}
            />
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

export default ImportSheet;
