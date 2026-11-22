import React from "react";
import { Badge, formatNumber } from "../../../../ui";
import { money } from "../runFormat";
import { isTdsEntry } from "./runChecks";
import styles from "../PayrollRunDetailPage.module.css";

const amountText = (entry) =>
  entry.component_type === "Info"
    ? Number(entry.resolved_amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 4 })
    : money(entry.resolved_amount || 0);

const BreakdownLine = ({ entry }) => (
  <tr>
    <td>
      <div className={styles.lineName}>
        <span>{entry.component_name || entry.component_code}</span>
        {entry.component_name && entry.component_code && <span className={styles.lineCode}>{entry.component_code}</span>}
        {entry.statutory_tag && (
          <Badge size="sm" tone="info">
            {entry.statutory_tag}
          </Badge>
        )}
        {!entry.statutory_tag && isTdsEntry(entry) && (
          <Badge size="sm" tone="info">
            TDS
          </Badge>
        )}
        {entry.show_on_payslip === false && (
          <Badge size="sm" tone="neutral">
            Not on payslip
          </Badge>
        )}
      </div>
      {(entry.calculation_method || entry.formula_or_value) && (
        <div className={styles.lineMethod}>
          {entry.calculation_method && <span>{entry.calculation_method}</span>}
          {entry.formula_or_value && <code className={styles.formula}>{entry.formula_or_value}</code>}
        </div>
      )}
      {entry.warning && <div className={styles.lineWarning}>{entry.warning}</div>}
    </td>
    <td className={styles.lineAmount}>{amountText(entry)}</td>
  </tr>
);

const BreakdownSection = ({ title, hint, entries, total }) => {
  if (!entries.length) return null;
  return (
    <section className={styles.breakdownSection}>
      <header className={styles.breakdownHead}>
        <h3 className={styles.breakdownTitle}>{title}</h3>
        {hint && <span className={styles.breakdownHint}>{hint}</span>}
        <span className={styles.breakdownCount}>{formatNumber(entries.length)}</span>
      </header>
      <table className={styles.breakdownTable}>
        <thead className="sr-only">
          <tr>
            <th scope="col">Component</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, idx) => (
            <BreakdownLine key={`${entry.component_code}-${idx}`} entry={entry} />
          ))}
        </tbody>
        {total !== undefined && (
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td className={styles.lineAmount}>{money(total)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  );
};

export default BreakdownSection;
