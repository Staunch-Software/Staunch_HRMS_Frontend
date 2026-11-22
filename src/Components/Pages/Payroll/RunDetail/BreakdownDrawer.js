import React from "react";
import { Info } from "lucide-react";
import { Alert, Button, Drawer, KeyValue, StatusPill, formatNumber } from "../../../../ui";
import { money } from "../runFormat";
import BreakdownSection from "./BreakdownSection";
import styles from "../PayrollRunDetailPage.module.css";

const META = "_PAY_GROUP";
const NOTE = "_SYSTEM_NOTE";
const SECTIONS = [
  { type: "Earning", title: "Earnings", total: true },
  { type: "Deduction", title: "Deductions", total: true },
  { type: "Reimbursement", title: "Reimbursements", total: true },
  { type: "EmployerCost", title: "Employer cost", hint: "Not deducted from the employee", total: true },
  { type: "Info", title: "Information" },
];
const KNOWN = SECTIONS.map((s) => s.type);

const sum = (entries) => entries.reduce((acc, e) => acc + Number(e.resolved_amount || 0), 0);

const BreakdownDrawer = ({ lineItem, onClose }) => {
  const li = lineItem;
  const entries = li?.computationBreakdown || [];
  const meta = entries.find((e) => e.component_code === META);
  const notes = entries.filter((e) => e.component_code === NOTE);
  const lines = entries.filter((e) => e.component_code !== META && e.component_code !== NOTE);
  const other = lines.filter((e) => !KNOWN.includes(e.component_type));
  const snapshot = li?.employeeSnapshot || {};

  return (
    <Drawer
      open={Boolean(li)}
      onClose={onClose}
      size="lg"
      title={snapshot.name || (li ? `Employee #${li.employeeId}` : "")}
      subtitle={[snapshot.employee_code, snapshot.designation, snapshot.department].filter(Boolean).join(" · ")}
      footer={<Button onClick={onClose}>Close</Button>}
    >
      {li && (
        <div className={styles.drawerStack}>
          <div className={styles.drawerStatus}>
            <StatusPill status={li.status} />
            {meta && (
              <span className={styles.metaNote}>
                <Info aria-hidden="true" />
                Pay group {meta.formula_or_value}
                {meta.definition_version !== undefined && meta.definition_version !== null
                  ? ` · definition v${meta.definition_version}`
                  : ""}
              </span>
            )}
          </div>

          {li.errorMessage && (
            <Alert tone="danger" title="Calculation error">
              {li.errorMessage}
            </Alert>
          )}

          <div className={styles.drawerSummary}>
            <KeyValue
              columns={3}
              items={[
                { label: "Gross", value: money(li.grossEarnings) },
                { label: "Deductions", value: money(li.totalDeductions) },
                { label: "Net pay", value: <strong>{money(li.netPay)}</strong> },
                { label: "Reimbursements", value: money(li.totalReimbursements) },
                { label: "Paid days", value: li.paidDays === null || li.paidDays === undefined ? null : formatNumber(li.paidDays) },
                { label: "LOP days", value: li.lopDays === null || li.lopDays === undefined ? null : formatNumber(li.lopDays) },
                { label: "Bank", value: snapshot.bank_name },
                { label: "Account", value: snapshot.account_number_masked },
                { label: "IFSC", value: snapshot.ifsc_code },
              ]}
            />
          </div>

          {SECTIONS.map((section) => {
            const group = lines.filter((e) => e.component_type === section.type);
            return (
              <BreakdownSection
                key={section.type}
                title={section.title}
                hint={section.hint}
                entries={group}
                total={section.total ? sum(group) : undefined}
              />
            );
          })}
          <BreakdownSection title="Other" entries={other} />

          {notes.length > 0 && (
            <Alert tone="warning" title="Engine notes">
              <ul className={styles.issueList}>
                {notes.map((entry, idx) => (
                  <li key={idx}>{entry.warning}</li>
                ))}
              </ul>
            </Alert>
          )}

          {!lines.length && !li.errorMessage && <p className={styles.muted}>No breakdown lines were recorded for this employee.</p>}
        </div>
      )}
    </Drawer>
  );
};

export default BreakdownDrawer;
