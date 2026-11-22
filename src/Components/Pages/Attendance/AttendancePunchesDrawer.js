// Raw biometric punches of one employee-day (what the log row was built from).
import React, { useEffect, useState } from "react";
import { Fingerprint, Pencil } from "lucide-react";
import styles from "./AttendanceLogContent.module.css";
import Drawer from "../../../ui/Drawer";
import Button from "../../../ui/Button";
import DataTable from "../../../ui/DataTable";
import Alert from "../../../ui/Alert";
import { StatusPill } from "../../../ui/Badge";
import { formatDate } from "../../../ui/format";
import { attendanceApiService } from "../../../services/attendanceApiService";
import { hhmm, overrideTitle } from "./attendanceLogUtils";

const columns = [
  { key: "eventDatetime", header: "Punch time", render: (p) => hhmm(p.eventDatetime) },
  {
    key: "direction",
    header: "Direction",
    render: (p) => <StatusPill status={p.direction} label={p.direction} tone={p.direction === "IN" ? "success" : "neutral"} size="sm" />,
  },
  { key: "deviceName", header: "Device", render: (p) => p.deviceName || "Mobile app" },
  { key: "rawUserid", header: "Matrix user ID" },
  {
    key: "receivedAt",
    header: "Received by Matrix",
    render: (p) => (p.receivedAt ? `${formatDate(p.receivedAt.slice(0, 10), "short")} ${hhmm(p.receivedAt)}` : "-"),
  },
];

const AttendancePunchesDrawer = ({ row, onClose, onEdit }) => {
  const [punches, setPunches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!row) return undefined;
    let alive = true;
    setLoading(true);
    setError("");
    setPunches([]);
    attendanceApiService
      .getPunches({ workDate: row.workDate, employeeCode: row.employeeCode })
      .then((data) => alive && setPunches(data))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [row]);

  const empty = row?.override
    ? `No biometric punches for this day - entered by HR (${overrideTitle(row.override)}).`
    : "No biometric punches for this day.";

  return (
    <Drawer
      open={Boolean(row)}
      onClose={onClose}
      size="lg"
      title="Raw punches"
      subtitle={row ? `${row.employeeName || row.username || row.employeeCode} (${row.employeeCode}) · ${formatDate(row.workDate, "weekday")}` : ""}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {row?.employeeId && (
            <Button variant="primary" iconLeft={Pencil} onClick={() => onEdit(row)}>
              Correct this day
            </Button>
          )}
        </>
      }
    >
      {error && <Alert tone="danger" title="Could not load the punches">{error}</Alert>}
      {!error && (
        <div className={styles.punchTable}>
          <DataTable
            columns={columns}
            rows={punches}
            loading={loading}
            skeletonRows={3}
            dense
            emptyState={{ icon: Fingerprint, title: "No punches", text: empty }}
            caption="Biometric punches"
          />
        </div>
      )}
    </Drawer>
  );
};

export default AttendancePunchesDrawer;
