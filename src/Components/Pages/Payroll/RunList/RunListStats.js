import React from "react";
import { CalendarDays, FilePen, Hourglass, Wallet } from "lucide-react";
import { StatCard, formatCurrency, formatDate, formatNumber } from "../../../../ui";
import { AWAITING_APPROVAL, money, periodLabel } from "../runFormat";
import styles from "../RunPayrollPage.module.css";

const latestWithNet = (runs) =>
  runs
    .filter((r) => r.totalNet !== null && r.totalNet !== undefined)
    .sort((a, b) => String(b.periodEnd).localeCompare(String(a.periodEnd)) || b.id - a.id)[0];

const RunListStats = ({ runs, loading, onFilter }) => {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const thisMonth = runs.filter((r) => String(r.payDate || "").startsWith(monthKey)).length;
  const awaiting = runs.filter((r) => AWAITING_APPROVAL.includes(r.status)).length;
  const drafts = runs.filter((r) => r.status === "Draft").length;
  const failed = runs.filter((r) => r.status === "Failed").length;
  const last = latestWithNet(runs);

  return (
    <div className={styles.stats}>
      <StatCard
        loading={loading}
        icon={CalendarDays}
        tone="primary"
        label="Runs this month"
        value={formatNumber(thisMonth)}
        footnote={`Pay date in ${formatDate(now, "month")}`}
      />
      <StatCard
        loading={loading}
        icon={Hourglass}
        tone="warning"
        label="Awaiting approval"
        value={formatNumber(awaiting)}
        footnote="Calculated, not yet approved"
        onClick={awaiting ? () => onFilter("awaiting") : undefined}
      />
      <StatCard
        loading={loading}
        icon={Wallet}
        tone="success"
        label="Last net pay"
        value={last ? formatCurrency(last.totalNet, { compact: true }) : "-"}
        footnote={last ? `${periodLabel(last.periodStart, last.periodEnd)} · ${money(last.totalNet)}` : "No calculated run yet"}
        to={last ? `/app/payroll/run-payroll/${last.id}` : undefined}
      />
      <StatCard
        loading={loading}
        icon={FilePen}
        tone="neutral"
        label="Drafts"
        value={formatNumber(drafts)}
        footnote={failed ? `${failed} failed run${failed === 1 ? "" : "s"} too` : "Not yet calculated"}
        onClick={drafts ? () => onFilter("draft") : undefined}
      />
    </div>
  );
};

export default RunListStats;
