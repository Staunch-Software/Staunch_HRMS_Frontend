import React from "react";
import { Building2, Calculator, MinusCircle, PlusCircle, Wallet } from "lucide-react";
import { Alert, Button, Card, EmptyState, Grid, Skeleton, StatCard, formatCurrency, formatNumber } from "../../../../ui";
import TestLinesTable from "./TestLinesTable";
import TestPayslip from "./TestPayslip";
import styles from "./PayGroups.module.css";

const SOURCE_TEXT = { pay_profile: "employee's pay profile", none: "values typed here", "pay_profile+overrides": "pay profile with your overrides", "none+overrides": "values typed here" };
const INPUT_TEXT = { monthly_input: "the employee's monthly input", body: "inputs typed here", none: "no monthly input (full month assumed)" };

const TestResults = ({ result, running, draft, onGoToLine }) => {
  if (running && !result) return <Card><Skeleton lines={6} /></Card>;
  if (!result) {
    return (
      <Card>
        <EmptyState icon={Calculator} title="No calculation yet" text="Fill in the values on the left and press Calculate to see every line worked out." />
      </Card>
    );
  }
  const { error, totals } = result;
  const lineIndex = error?.line ? draft.lines.findIndex((l) => String(l.code).toUpperCase() === String(error.line).toUpperCase()) : -1;
  const days = totals ? `${formatNumber(totals.paid_days)} paid days${Number(totals.lop_days) ? ` · ${formatNumber(totals.lop_days)} LOP` : ""}` : null;

  return (
    <>
      {error && (
        <Alert
          tone="danger"
          title={error.line ? `Line ${error.line}${error.field && error.field !== "formula" ? ` (${error.field})` : ""} failed` : "The calculation failed"}
          action={lineIndex >= 0 ? <Button size="sm" onClick={() => onGoToLine(lineIndex)}>Edit line</Button> : null}
        >
          {error.message}
          {error.position ? ` (character ${error.position})` : ""}
          {result.validation?.errors?.length > 0 && <ul className={styles.issueList}>{result.validation.errors.map((e, i) => <li key={i}>{e.path}: {e.message}</li>)}</ul>}
        </Alert>
      )}
      {result.warnings?.length > 0 && (
        <Alert tone="warning" title="Warnings">
          <ul className={styles.issueList}>{result.warnings.map((w, i) => <li key={i}>{typeof w === "string" ? w : w.message || JSON.stringify(w)}</li>)}</ul>
        </Alert>
      )}
      {totals && (
        <Grid min={170}>
          <StatCard icon={PlusCircle} tone="success" label="Gross" value={formatCurrency(totals.gross)} footnote={days} />
          <StatCard icon={MinusCircle} tone="danger" label="Deductions" value={formatCurrency(totals.total_deductions)} />
          <StatCard icon={Wallet} tone="primary" label="Net pay" value={formatCurrency(totals.net_pay)} />
          <StatCard icon={Building2} tone="info" label="Employer cost" value={formatCurrency(totals.employer_cost)} />
        </Grid>
      )}
      <p className={styles.metaText}>
        {result.employee ? `${result.employee.name} (${result.employee.employee_code}) · ` : ""}
        {result.month}, {result.days_in_month} days · profile from {SOURCE_TEXT[result.profile_source] || result.profile_source || "-"}
        {result.inputs?.source ? ` · attendance from ${INPUT_TEXT[result.inputs.source] || result.inputs.source}` : ""}
      </p>
      {result.lines?.length > 0 && <TestLinesTable lines={result.lines} errorLine={error?.line} />}
      {result.ok && <TestPayslip items={result.line_items} />}
    </>
  );
};

export default TestResults;
