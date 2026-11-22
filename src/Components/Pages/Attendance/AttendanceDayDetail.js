// Details of one calendar day: punches, worked time, LOP, leave, correction and flags.
import React from "react";
import { Pencil } from "lucide-react";
import styles from "./AttendanceMonthCalendar.module.css";
import Button from "../../../ui/Button";
import Badge, { statusTone } from "../../../ui/Badge";
import KeyValue from "../../../ui/KeyValue";
import {
  FLAG_LABELS, HALF_SHORT, LOP_REASON_LABELS, SOURCE_LABELS, STATUS_LABELS, fmtDays, fmtMinutes, formatLongDate,
} from "./attendanceCalendarUtils";

// Punch time with the device it came from, e.g. "09:20" + "Main Door".
const Punch = ({ time, device }) => (
  <span className={styles.punch}>
    {time || "--:--"}
    {time && device && <span className={styles.device}>{device}</span>}
  </span>
);

const DAY_TONES = { LEAVE: "info", HOLIDAY: "primary", OFF: "neutral", NO_DATA: "warning", WFH: "success" };
const FLAG_TONES = {
  CORRECTED: "info", WORKED_ON_OFF: "success", PERMISSION_LOP: "danger", LATE_CHARGED: "danger", LATE_BLOCK_START: "danger",
  WFH: "success",
};

const DayDetail = ({ day, onEdit, onClose, extraActions }) => {
  if (!day) return null;
  const lopReasons = Object.entries(day.lop_reasons || {});
  const items = [
    { label: "Entry", value: <Punch time={day.in} device={day.entry_device} /> },
    { label: "Exit", value: <Punch time={day.out} device={day.exit_device} /> },
    { label: "Worked", value: fmtMinutes(day.worked_minutes) },
    { label: "Present", value: fmtDays(day.present) },
    Number(day.wfh || 0) > 0 && {
      label: "Work from home",
      value: `${fmtDays(day.wfh)} day${HALF_SHORT[day.wfh_half] ? ` (${HALF_SHORT[day.wfh_half]})` : ""}`,
    },
    {
      label: "Loss of pay",
      value: `${fmtDays(day.lop)}${
        lopReasons.length ? ` (${lopReasons.map(([k, v]) => `${LOP_REASON_LABELS[k] || k} ${fmtDays(v)}`).join(", ")})` : ""
      }`,
    },
    day.late_minutes > 0 && { label: "Late by", value: `${day.late_minutes} min${day.late ? "" : " (excused)"}` },
    day.permission_minutes > 0 && {
      label: "Permission",
      value:
        (day.permissions || []).length > 1
          ? day.permissions.map((m) => `${m} min`).join(" + ")
          : `${day.permission_minutes} min`,
    },
    (day.leave || []).length > 0 && {
      label: "Leave",
      value: day.leave
        .map(
          (p) =>
            `${p.name} ${fmtDays(p.days)}${HALF_SHORT[p.half] ? ` (${HALF_SHORT[p.half]})` : ""}` +
            (Number(p.lop_days) > 0 ? `, ${fmtDays(p.lop_days)} unpaid` : "")
        )
        .join("; "),
    },
    day.override_source && {
      label: "Correction",
      value:
        `${SOURCE_LABELS[day.override_source] || day.override_source}` +
        (day.status_code ? ` (${day.status_code}${day.leave_type_code ? ` ${day.leave_type_code}` : ""})` : "") +
        (day.override_reason ? `: ${day.override_reason}` : ""),
    },
  ];
  const label = STATUS_LABELS[day.status] || day.status;

  return (
    <section className={styles.detail} aria-label={`Details for ${formatLongDate(day.date)}`}>
      <div className={styles.detailHeader}>
        <div className={styles.detailTitle}>
          {formatLongDate(day.date)}
          <Badge tone={DAY_TONES[day.status] || statusTone(day.status)} size="sm" dot>
            {label}
            {day.holiday_name ? ` · ${day.holiday_name}` : ""}
          </Badge>
        </div>
        <div className={styles.detailActions}>
          {extraActions}
          {onEdit && (
            <Button size="sm" variant="primary" iconLeft={Pencil} onClick={() => onEdit(day)}>
              Correct this day
            </Button>
          )}
          {onClose && (
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>
      <KeyValue items={items.filter(Boolean)} columns={3} className={styles.detailGrid} />
      {(day.flags || []).length > 0 && (
        <div className={styles.flags}>
          {day.flags.map((f) => (
            <Badge key={f} tone={FLAG_TONES[f] || (f.startsWith("LATE") || f.startsWith("MISSING") ? "warning" : "neutral")} size="sm">
              {FLAG_LABELS[f] || f}
            </Badge>
          ))}
        </div>
      )}
      {(day.notes || []).length > 0 && (
        <ul className={styles.notes}>
          {day.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default DayDetail;
