// Month calendar of resolved attendance days (monthly processing output),
// shared by HR's Monthly Summary and the employee portal. `days` are the API
// day objects (snake_case, day counts as strings).
import React from "react";
import styles from "./AttendanceMonthCalendar.module.css";
import { cx } from "../../../ui/utils";
import { STATUS_LABELS, cellLabel, fmtDays, formatLongDate } from "./attendanceCalendarUtils";

export { STATUS_LABELS, fmtDays, lopParts, fmtMinutes, formatLongDate } from "./attendanceCalendarUtils";
export { default as DayDetail } from "./AttendanceDayDetail";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEGEND = ["PRESENT", "WFH", "LATE", "HALF_DAY", "LEAVE", "OFF", "HOLIDAY", "ABSENT", "NOT_EMPLOYED"];

export const AttendanceLegend = () => (
  <ul className={styles.legend} aria-label="Legend">
    {LEGEND.map((s) => (
      <li key={s} className={styles.legendItem}>
        <span className={cx(styles.swatch, styles[`st_${s}`])} aria-hidden="true" />
        {STATUS_LABELS[s]}
      </li>
    ))}
    <li className={styles.legendItem}>
      <span className={styles.swatchDot} aria-hidden="true" />
      Corrected by HR
    </li>
    <li className={styles.legendItem}>
      <span className={styles.awaitingDot} aria-hidden="true" />
      Awaiting device upload (OUT punch may still arrive, no LOP yet)
    </li>
  </ul>
);

const AttendanceMonthCalendar = ({ days = [], selectedDate, onSelect }) => {
  if (!days.length) return null;
  const first = new Date(`${days[0].date}T00:00:00`);
  const leading = (first.getDay() + 6) % 7;

  return (
    <div className={styles.calendar}>
      {WEEKDAYS.map((w) => (
        <div key={w} className={styles.weekday}>
          {w}
        </div>
      ))}
      {Array.from({ length: leading }).map((_, i) => (
        <div key={`blank-${i}`} className={styles.blank} />
      ))}
      {days.map((day) => {
        const Tag = onSelect ? "button" : "div";
        const lop = Number(day.lop || 0);
        const label = STATUS_LABELS[day.status] || day.status;
        return (
          <Tag
            key={day.date}
            type={onSelect ? "button" : undefined}
            className={cx(styles.cell, styles[`st_${day.status}`], selectedDate === day.date && styles.selected)}
            onClick={onSelect ? () => onSelect(day) : undefined}
            aria-pressed={onSelect ? selectedDate === day.date : undefined}
            title={`${formatLongDate(day.date)}: ${label}`}
          >
            <span className={styles.cellTop}>
              <span className={styles.dayNumber}>{Number(day.date.slice(8, 10))}</span>
              {(day.flags || []).includes("CORRECTED") && <span className={styles.correctedDot} aria-label="Corrected by HR" />}
              {(day.flags || []).includes("AWAITING_UPLOAD") && (
                <span className={styles.awaitingDot} aria-label="Awaiting device upload" />
              )}
            </span>
            <span className={styles.statusLabel}>{cellLabel(day)}</span>
            {(day.in || day.out) && (
              <span className={styles.times}>
                {day.in || "--:--"}–{day.out || "--:--"}
              </span>
            )}
            {lop > 0 && <span className={styles.lopTag}>LOP {fmtDays(lop)}</span>}
            {lop > 0 && <span className={styles.lopDot} aria-hidden="true" />}
          </Tag>
        );
      })}
    </div>
  );
};

export default AttendanceMonthCalendar;
