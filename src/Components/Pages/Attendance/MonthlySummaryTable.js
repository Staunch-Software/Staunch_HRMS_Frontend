// Results table of the Monthly Summary; clicking a row opens the employee's month.
import React from "react";
import { CalendarRange } from "lucide-react";
import styles from "./MonthlySummaryContent.module.css";
import DataTable from "../../../ui/DataTable";
import IconButton from "../../../ui/IconButton";
import Badge, { StatusPill } from "../../../ui/Badge";
import { cx } from "../../../ui/utils";
import { fmtDays } from "./attendanceCalendarUtils";
import { lateTitle, rowFlags } from "./monthlySummaryUtils";

const StatusCell = ({ row }) => (
  <span className={styles.stack}>
    {row.status === "SENT" ? (
      <StatusPill status="SENT" size="sm" />
    ) : row.changedSinceSent ? (
      <span title="Re-processed with different figures; send again">
        <StatusPill status="Changed since sent" tone="warning" size="sm" />
      </span>
    ) : (
      <StatusPill status="PROCESSED" tone="info" size="sm" />
    )}
    {row.sentAt && row.sentBy && <span className={styles.muted}>by {row.sentBy}</span>}
  </span>
);

const days = (key, header) => ({
  key,
  header,
  align: "right",
  sortable: true,
  accessor: (r) => Number(r.totals[key] || 0),
  render: (r) => fmtDays(r.totals[key]),
});

const columns = [
  {
    key: "employee",
    header: "Employee",
    sortable: true,
    minWidth: 190,
    sortValue: (r) => r.employeeName || r.employeeCode,
    render: (r) => (
      <span className={styles.stack}>
        <span className={styles.name}>{r.employeeName}</span>
        <span className={styles.muted}>
          {r.employeeCode}
          {r.department ? ` · ${r.department}` : ""}
        </span>
      </span>
    ),
  },
  { key: "working_days", header: "Working days", align: "right", sortable: true, accessor: (r) => Number(r.totals.working_days || 0) },
  days("present_days", "Present"),
  {
    ...days("wfh_days", "WFH"),
    render: (r) => <span title="Approved work-from-home days, included in Present">{fmtDays(r.totals.wfh_days)}</span>,
  },
  days("paid_leave_days", "Paid leave"),
  { key: "off_days", header: "Offs", align: "right", sortable: true, accessor: (r) => Number(r.totals.off_days || 0) },
  { key: "late_count", header: "Lates", align: "right", sortable: true, accessor: (r) => Number(r.totals.late_count || 0) },
  {
    ...days("late_lop", "Late LOP"),
    render: (r) => <span title={lateTitle(r.totals)}>{fmtDays(r.totals.late_lop)}</span>,
  },
  days("permission_lop", "Permission LOP"),
  days("absent_lop", "Absent"),
  {
    key: "lopDays",
    header: "Total LOP",
    align: "right",
    sortable: true,
    render: (r) => <span className={cx(r.lopDays > 0 && styles.lop)}>{fmtDays(r.lopDays)}</span>,
  },
  { key: "status", header: "Status", sortable: true, render: (r) => <StatusCell row={r} /> },
  {
    key: "flags",
    header: "Flags",
    minWidth: 160,
    render: (r) => (
      <span className={styles.flags}>
        {rowFlags(r.totals).map(([label, warn]) => (
          <Badge key={label} tone={warn ? "warning" : "neutral"} size="sm">
            {label}
          </Badge>
        ))}
      </span>
    ),
  },
];

const MonthlySummaryTable = ({ rows, loading, emptyText, onOpen }) => (
  <DataTable
    columns={columns}
    rows={rows}
    rowKey="employeeId"
    loading={loading}
    skeletonRows={8}
    pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
    onRowClick={onOpen}
    emptyState={{ icon: CalendarRange, title: "Nothing to show", text: emptyText }}
    caption="Monthly attendance results by employee"
    rowActions={(r) => <IconButton icon={CalendarRange} label="Open month calendar" size="sm" onClick={() => onOpen(r)} />}
  />
);

export default MonthlySummaryTable;
