import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Alert, Badge, formatNumber } from "../../../../ui";
import styles from "../PayrollExcelImportModal.module.css";

const ImportResult = ({ result, onClose }) => (
  <div className={styles.stack}>
    <Alert tone="success" title={`Imported ${formatNumber(result.committed)} employees for ${result.period}`}>
      {result.profiles_created} new pay profile(s), {result.profiles_unchanged} unchanged; {result.inputs_created} monthly
      input(s) created, {result.inputs_updated} updated.
    </Alert>

    <div>
      <h3 className={styles.blockTitle}>Payroll runs</h3>
      <p className={styles.blockHint}>Created as Draft. Open each one to calculate it next.</p>
      <ul className={styles.runList}>
        {result.runs.map((r) => (
          <li key={r.run_id}>
            <Link to={`/app/payroll/run-payroll/${r.run_id}`} onClick={onClose} className={styles.runLink}>
              <span className={styles.runLinkText}>
                <span className={styles.runLinkTitle}>
                  Run #{r.run_id} · {r.pay_group_code}
                </span>
                <span className={styles.muted}>{r.employees} employee(s)</span>
              </span>
              <Badge tone={r.created ? "success" : "neutral"} size="sm">
                {r.created ? "Created" : "Reused"}
              </Badge>
              <ChevronRight className={styles.runLinkIcon} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>

    {result.skipped.length > 0 && (
      <div>
        <h3 className={styles.blockTitle}>Skipped rows ({result.skipped.length})</h3>
        <ul className={styles.skippedList}>
          {result.skipped.map((s) => (
            <li key={`${s.sheet}|${s.row_number}`}>
              <span className={styles.skippedWhere}>
                {s.sheet} row {s.row_number} {s.excel_name ? `(${s.excel_name})` : ""}
              </span>
              <span className={styles.muted}>{s.reason}</span>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

export default ImportResult;
