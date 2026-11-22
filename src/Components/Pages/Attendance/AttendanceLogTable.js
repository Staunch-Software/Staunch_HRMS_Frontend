import React from "react";
import { CalendarSearch, Fingerprint, Pencil } from "lucide-react";
import styles from "./AttendanceLogContent.module.css";
import DataTable from "../../../ui/DataTable";
import IconButton from "../../../ui/IconButton";
import Badge from "../../../ui/Badge";
import { cx } from "../../../ui/utils";
import { formatDate } from "../../../ui/format";
import { formatWorked, hhmm, rowKey, statusBadges } from "./attendanceLogUtils";

// One punch cell: time, "*" when the OUT is the day's last punch, device in small text.
const PunchCell = ({ time, device, corrected, biometric, fallback }) => (
  <span className={styles.punch} title={corrected ? `Biometric: ${hhmm(biometric) || "none"}` : undefined}>
    <span className={cx(styles.time, corrected && styles.corrected)}>
      {hhmm(time) || "-"}
      {fallback && (
        <span className={styles.fallbackMark} title="Last punch of the day (no OUT punch recorded)">
          *
        </span>
      )}
    </span>
    {time && device && <span className={styles.device}>{device}</span>}
  </span>
);

const columns = [
  {
    key: "employee",
    header: "Employee",
    sortable: true,
    minWidth: 180,
    sortValue: (r) => r.employeeName || r.username || r.employeeCode,
    render: (r) => (
      <span className={styles.person}>
        <span className={styles.name}>{r.employeeName || r.username || "-"}</span>
        <span className={styles.code}>{r.employeeCode}</span>
      </span>
    ),
  },
  { key: "workDate", header: "Date", sortable: true, render: (r) => <span className={styles.nowrap}>{formatDate(r.workDate)}</span> },
  {
    key: "punchIn",
    header: "Check-in",
    sortable: true,
    sortValue: (r) => hhmm(r.punchIn),
    render: (r) => (
      <PunchCell time={r.punchIn} device={r.entryDevice} corrected={r.punchInSource === "OVERRIDE"} biometric={r.matrixPunchIn} />
    ),
  },
  {
    key: "punchOut",
    header: "Check-out",
    sortable: true,
    sortValue: (r) => hhmm(r.punchOut),
    render: (r) => (
      <PunchCell
        time={r.punchOut}
        device={r.exitDevice}
        corrected={r.punchOutSource === "OVERRIDE"}
        biometric={r.matrixPunchOut}
        fallback={r.isFallbackOut}
      />
    ),
  },
  {
    key: "workedMinutes",
    header: "Worked",
    align: "right",
    sortable: true,
    render: (r) => <span className={styles.nowrap}>{formatWorked(r.workedMinutes)}</span>,
  },
  { key: "department", header: "Department", sortable: true },
  {
    key: "status",
    header: "Status",
    minWidth: 160,
    render: (r) => (
      <span className={styles.badges}>
        {statusBadges(r).map((b) => (
          <Badge key={b.key} tone={b.tone} size="sm" dot title={b.title}>
            {b.label}
          </Badge>
        ))}
      </span>
    ),
  },
];

const AttendanceLogTable = ({ rows, loading, emptyText, onEdit, onShowPunches }) => (
  <DataTable
    columns={columns}
    rows={rows}
    rowKey={rowKey}
    loading={loading}
    skeletonRows={8}
    pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
    onRowClick={onShowPunches}
    emptyState={{ icon: CalendarSearch, title: "No attendance records", text: emptyText }}
    caption="Attendance by employee and day"
    rowActions={(r) => (
      <>
        <IconButton icon={Fingerprint} label="Show raw punches" size="sm" onClick={() => onShowPunches(r)} />
        <IconButton
          icon={Pencil}
          label="Edit"
          title={r.employeeId ? "Correct this day" : "Link this ID to an employee before correcting it"}
          size="sm"
          disabled={!r.employeeId}
          onClick={() => onEdit(r)}
        />
      </>
    )}
  />
);

export default AttendanceLogTable;
