import React, { useMemo, useState } from "react";
import Card from "../../../ui/Card";
import SegmentedControl from "../../../ui/SegmentedControl";
import LineChart from "../../../ui/charts/LineChart";
import { formatDate, formatPercent } from "../../../ui/format";

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
];

/** Present vs expected head count per day. */
const AttendanceTrendCard = ({ trend = [], loading }) => {
  const [days, setDays] = useState(30);
  const points = useMemo(() => trend.slice(-days), [trend, days]);
  const working = points.filter((p) => p.expected > 0 && p.percent !== null);
  const average = working.length ? working.reduce((s, p) => s + p.percent, 0) / working.length : null;

  const labels = useMemo(() => points.map((p) => formatDate(p.date, "short")), [points]);
  const series = useMemo(
    () => [
      { label: "Present", data: points.map((p) => p.present), color: "blue", fill: true },
      { label: "Expected", data: points.map((p) => p.expected), color: "slate", dashed: true },
    ],
    [points]
  );

  return (
    <Card
      title="Attendance trend"
      subtitle={average === null ? "Present vs expected each day" : `Average ${formatPercent(average)} on working days`}
      actions={<SegmentedControl size="sm" options={RANGES} value={days} onChange={setDays} ariaLabel="Attendance range" />}
    >
      <LineChart
        labels={labels}
        series={series}
        height={260}
        loading={loading}
        yFormat={(v) => Math.round(v).toLocaleString("en-IN")}
        emptyText="Daily attendance will appear once punches are synced or uploaded."
        ariaLabel="Employees present versus expected per day"
      />
    </Card>
  );
};

export default AttendanceTrendCard;
