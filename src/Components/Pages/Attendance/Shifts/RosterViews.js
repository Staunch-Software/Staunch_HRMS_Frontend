import React from "react";
import moment from "moment";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, IconButton, SegmentedControl } from "../../../../ui";
import styles from "./ShiftManagement.module.css";

const views = ["day", "week", "month", "year"].map(value => ({
  value, label: value[0].toUpperCase() + value.slice(1),
}));

// Work dates and times are wall times. An overnight shift ends on the following date.
export function shiftEvent(assignment, shift, worker, timed) {
  const day = assignment.work_date;
  const start = timed ? moment(day + "T" + shift.start_time) : moment(day);
  const end = timed ? moment(day + "T" + shift.end_time) : moment(day);
  if (!timed || shift.end_time < shift.start_time) end.add(1, "day");
  return {
    id: assignment.id, title: worker.name + " · " + shift.name, label: worker.name + " · " + worker.code,
    day, shift, start: start.toDate(), end: end.toDate(), allDay: !timed,
  };
}

export function RosterHeader({ anchor, navigate, view, setView }) {
  const unit = view === "list" ? "month" : view;
  const move = n => navigate(anchor.clone().add(n, unit).format("YYYY-MM-DD"));
  const heading = unit === "week"
    ? anchor.clone().startOf("week").format("D MMM") + " – " + anchor.clone().endOf("week").format("D MMM YYYY")
    : anchor.format(unit === "day" ? "D MMMM YYYY" : unit === "year" ? "YYYY" : "MMMM YYYY");
  return <div className={styles.controls}>
    <div className={styles.month}>
      <IconButton label={"Previous " + unit} icon={ChevronLeft} onClick={() => move(-1)} />
      <strong aria-live="polite">{heading}</strong>
      <IconButton label={"Next " + unit} icon={ChevronRight} onClick={() => move(1)} />
    </div>
    <Button size="sm" onClick={() => navigate(moment().format("YYYY-MM-DD"))}>Today</Button>
    <SegmentedControl ariaLabel="Calendar view" size="sm" options={views} value={view} onChange={setView} />
    <Button size="sm" variant={view === "list" ? "soft" : "secondary"}
      onClick={() => setView(view === "list" ? "month" : "list")}>{view === "list" ? "Calendar" : "List view"}</Button>
  </div>;
}

export function WeekStrip({ anchor, events, navigate }) {
  const first = anchor.clone().startOf("week");
  return <div className={styles.weekStrip} role="group" aria-label="Days in this week">
    {Array.from({ length: 7 }, (_, i) => {
      const day = first.clone().add(i, "days");
      const end = day.clone().add(1, "day");
      const count = events.filter(event => event.start < end && event.end > day).length;
      const key = day.format("YYYY-MM-DD");
      return <button type="button" key={key}
        aria-label={day.format("dddd, D MMMM") + (count === 1 ? ", 1 shift" : ", " + count + " shifts")}
        aria-pressed={day.isSame(anchor, "day")} data-shift={count > 0} onClick={() => navigate(key)}>
        {day.format("dd")}<strong>{day.date()}</strong>
      </button>;
    })}
  </div>;
}

export function YearGrid({ anchor, daily, onOpen }) {
  return <div className={styles.year}>
    {moment.months().map((month, index) => {
      const first = anchor.clone().startOf("year").month(index);
      const dates = Array.from({length:first.daysInMonth()}, (_, i) => first.clone().date(i + 1).format("YYYY-MM-DD"));
      const count = dates.reduce((sum, day) => sum + (daily[day] || 0), 0);
      return <button key={month} type="button" onClick={() => onOpen(dates[0])}>
        <strong>{month}</strong><span>{count} {count === 1 ? "shift" : "shifts"}</span>
        <span className={styles.mini} aria-hidden="true">
          {moment.weekdaysMin(true).map(name => <b key={name}>{name}</b>)}
          {dates.map((day, i) => <span key={day} data-shift={!!daily[day]}
            style={i === 0 ? {gridColumnStart:first.weekday() + 1} : undefined}>{i+1}</span>)}
        </span>
      </button>;
    })}
  </div>;
}
