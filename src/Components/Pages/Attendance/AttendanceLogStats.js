import React, { useMemo } from "react";
import { LogOut, PencilLine, Timer, UserCheck } from "lucide-react";
import StatCard from "../../../ui/StatCard";
import { Grid } from "../../../ui/PageHeader";
import { formatDate, formatNumber } from "../../../ui/format";
import { computeLogStats, hhmm } from "./attendanceLogUtils";

// KPI tiles over the loaded date range (before the table filters).
const AttendanceLogStats = ({ rows, dateFrom, dateTo, grace, loading }) => {
  const s = useMemo(() => computeLogStats(rows, grace), [rows, grace]);
  const single = dateFrom === dateTo;
  const range = single
    ? formatDate(dateFrom, "weekday")
    : `${formatDate(dateFrom, "short")} – ${formatDate(dateTo, "short")}`;
  const unit = single ? "employees" : "employee-days";
  const graceText = grace ? hhmm(`T${grace}`) : null;

  return (
    <Grid min={160}>
      <StatCard
        loading={loading}
        icon={UserCheck}
        tone="success"
        label={single ? "Present" : "Present (employee-days)"}
        value={formatNumber(s.present)}
        footnote={`${formatNumber(rows.length)} ${unit} with attendance · ${range}`}
      />
      <StatCard
        loading={loading}
        icon={Timer}
        tone="warning"
        label="Late"
        value={graceText ? formatNumber(s.late) : "-"}
        footnote={graceText ? `In after ${graceText} (default policy)` : "Grace time not available"}
      />
      <StatCard
        loading={loading}
        icon={LogOut}
        tone="danger"
        label="Missing OUT"
        value={formatNumber(s.missingOut)}
        footnote={
          s.lastPunchOut > 0
            ? `Single punch · ${formatNumber(s.lastPunchOut)} more use the last punch as OUT`
            : "Single punch, no OUT time"
        }
      />
      <StatCard
        loading={loading}
        icon={PencilLine}
        tone="info"
        label="Corrected days"
        value={formatNumber(s.corrected)}
        footnote="Edited or uploaded by HR"
      />
    </Grid>
  );
};

export default AttendanceLogStats;
