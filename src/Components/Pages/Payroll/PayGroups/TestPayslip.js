// What the payroll run would record: payslip lines incl. TDS, ad-hoc inputs and round off.
import React from "react";
import { Badge, Card, DataTable, formatCurrency } from "../../../../ui";
import styles from "./PayGroups.module.css";

const TONES = { Earning: "success", Deduction: "danger", EmployerCost: "info", Info: "neutral" };

const columns = [
  {
    key: "component_name",
    header: "Payslip line",
    render: (r) => (
      <span className={styles.nameCell}>
        <span className={styles.nameText}>{r.component_name}</span>
        <span className={styles.codeText}>{r.component_code}</span>
      </span>
    ),
  },
  { key: "component_type", header: "Type", render: (r) => <Badge size="sm" tone={TONES[r.component_type] || "neutral"}>{r.component_type === "EmployerCost" ? "Employer cost" : r.component_type}</Badge> },
  { key: "resolved_amount", header: "Amount", align: "right", render: (r) => formatCurrency(r.resolved_amount, { decimals: 2 }) },
];

const TestPayslip = ({ items = [] }) => {
  const rows = items.filter((i) => !String(i.component_code || "").startsWith("_") && i.show_on_payslip !== false);
  if (!rows.length) return null;
  return (
    <Card padding="none" title="As it would appear on the run" subtitle="Includes TDS, monthly ad-hoc inputs and net pay round off.">
      <DataTable dense columns={columns} rows={rows} rowKey={(r, i) => `${r.component_code}-${i}`} caption="Payslip lines" />
    </Card>
  );
};

export default TestPayslip;
