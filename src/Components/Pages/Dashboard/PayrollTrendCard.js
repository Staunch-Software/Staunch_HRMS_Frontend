import React, { useMemo, useState } from "react";
import Card from "../../../ui/Card";
import SegmentedControl from "../../../ui/SegmentedControl";
import BarChart from "../../../ui/charts/BarChart";
import { formatCurrency, humanize } from "../../../ui/format";

const RANGES = [
  { value: 3, label: "3 months" },
  { value: 6, label: "6 months" },
];
const money = (v) => formatCurrency(v, { compact: true });

/** Net pay + deductions stacked per month, so each bar's height is the gross cost. */
const summaryLine = (summary) => {
  if (!summary) return null;
  const statuses = Object.entries(summary.status_counts || {})
    .map(([status, n]) => `${n} ${humanize(status).toLowerCase()}`)
    .join(", ");
  return [
    `${summary.label}: gross ${money(summary.gross)}`,
    `deductions ${money(summary.deductions)}`,
    `TDS ${money(summary.tds)}`,
    `${summary.runs} ${summary.runs === 1 ? "run" : "runs"}${statuses ? ` (${statuses})` : ""}`,
  ].join(" · ");
};

const PayrollTrendCard = ({ trend = [], summary, loading }) => {
  const [months, setMonths] = useState(6);
  const points = useMemo(() => trend.slice(-months), [trend, months]);
  const total = points.reduce((sum, p) => sum + (p.gross || 0), 0);

  const labels = useMemo(() => points.map((p) => p.label.replace(/ (\d{2})(\d{2})$/, " '$2")), [points]);
  const series = useMemo(
    () => [
      { label: "Net pay", data: points.map((p) => p.net), color: "#29292b" },
      { label: "Deductions", data: points.map((p) => p.deductions), color: "amber" },
    ],
    [points]
  );

  return (
    <Card
      title="Payroll cost"
      subtitle={loading || !total ? "Gross pay per month" : `Gross ${formatCurrency(total)} over the last ${months} months`}
      actions={<SegmentedControl size="sm" options={RANGES} value={months} onChange={setMonths} ariaLabel="Payroll range" />}
      footer={!loading && summaryLine(summary)}
    >
      <BarChart
        labels={labels}
        series={series}
        stacked
        height={240}
        yFormat={money}
        loading={loading}
        emptyText="Calculated payroll runs will appear here."
        ariaLabel="Monthly payroll cost: net pay and deductions"
      />
    </Card>
  );
};

export default PayrollTrendCard;
