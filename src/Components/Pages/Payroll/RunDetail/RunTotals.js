import React from "react";
import { Banknote, Landmark, MinusCircle, Users, Wallet } from "lucide-react";
import { StatCard, formatCurrency, formatNumber } from "../../../../ui";
import { money } from "../runFormat";
import styles from "../PayrollRunDetailPage.module.css";

const compact = (v) => formatCurrency(v, { compact: true });

const RunTotals = ({ run, tds, loading }) => (
  <div className={styles.stats}>
    <StatCard loading={loading} icon={Users} tone="primary" label="Employees" value={formatNumber(run.employeeCount)} footnote="In this run" />
    <StatCard loading={loading} icon={Banknote} tone="info" label="Gross" value={compact(run.totalGross)} footnote={money(run.totalGross)} />
    <StatCard
      loading={loading}
      icon={MinusCircle}
      tone="warning"
      label="Deductions"
      value={compact(run.totalDeductions)}
      footnote={money(run.totalDeductions)}
    />
    <StatCard loading={loading} icon={Wallet} tone="success" label="Net pay" value={compact(run.totalNet)} footnote={money(run.totalNet)} />
    <StatCard
      loading={loading}
      icon={Landmark}
      tone="neutral"
      label="TDS"
      value={tds ? compact(tds.total) : "-"}
      footnote={tds ? `${money(tds.total)} · ${formatNumber(tds.employees)} employee(s)` : "Shown once line items load"}
    />
  </div>
);

export default RunTotals;
