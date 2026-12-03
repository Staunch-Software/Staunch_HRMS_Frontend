// Month grid of a team's leave, WFH and permissions: people rows x day columns.
import React, { useMemo } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./TeamCalendarGrid.module.css";
import Card from "../../ui/Card";
import Button from "../../ui/Button";
import IconButton from "../../ui/IconButton";
import Alert from "../../ui/Alert";
import Skeleton from "../../ui/Skeleton";
import EmptyState from "../../ui/EmptyState";
import Toolbar from "../../ui/Toolbar";
import { cx } from "../../ui/utils";
import { monthKey, monthLabel, shiftMonth } from "../../services/teamCalendarApiService";

const REQUEST_ORDER = { LEAVE: 0, WFH: 1, PERMISSION: 2 };
const HALF_TEXT = { FIRST_HALF: "first half", SECOND_HALF: "second half" };
const HALF_CLASS = { FIRST_HALF: styles.firstHalf, SECOND_HALF: styles.secondHalf };

const describe = (e) => {
  if (e.kind === "HOLIDAY") return `Holiday: ${e.name || e.label}`;
  if (e.kind === "WEEKLY_OFF") return "Weekly off";
  const bits = [e.status === "PENDING" ? "pending" : "approved", HALF_TEXT[e.half], e.detail].filter(Boolean);
  const name = e.kind === "LEAVE" ? `${e.name || e.label} (${e.label})` : e.name || e.label;
  return `${name}, ${bits.join(", ")}`;
};

const dayNumber = (iso) => Number(iso.slice(8, 10));

const Chip = ({ entry }) => (
  <span className={cx(styles.chip, styles[entry.kind], entry.status === "PENDING" && styles.pending,
    HALF_CLASS[entry.half])}>
    {entry.half && entry.half !== "FULL" ? "" : entry.label}
  </span>
);

const LEGEND = [
  { label: "Leave", entry: { kind: "LEAVE", label: "" } },
  { label: "Work from home", entry: { kind: "WFH", label: "" } },
  { label: "Permission", entry: { kind: "PERMISSION", label: "" } },
  { label: "Pending", entry: { kind: "LEAVE", status: "PENDING", label: "" } },
  { label: "Half day", entry: { kind: "LEAVE", label: "" }, half: true },
  { label: "Holiday", className: styles.holiday },
  { label: "Weekly off", className: styles.off },
];

const Legend = () => (
  <div className={styles.legend} aria-label="Legend">
    {LEGEND.map((item) => (
      <span key={item.label} className={styles.legendItem}>
        <span className={cx(styles.swatch, item.className, item.half && styles.swatchHalf)} aria-hidden="true">
          {item.entry && <Chip entry={item.entry} />}
        </span>
        {item.label}
      </span>
    ))}
  </div>
);

const Cell = ({ person, day, entries, today }) => {
  const requests = entries.filter((e) => REQUEST_ORDER[e.kind] !== undefined)
    .sort((a, b) => REQUEST_ORDER[a.kind] - REQUEST_ORDER[b.kind]);
  const holiday = entries.find((e) => e.kind === "HOLIDAY");
  const off = entries.find((e) => e.kind === "WEEKLY_OFF");
  const title = entries.length ? `${person.name}, ${day.date}: ${entries.map(describe).join("; ")}` : undefined;
  return (
    <td className={cx(styles.cell, holiday ? styles.holiday : off && styles.off, today && styles.today)} title={title}>
      {requests[0] && <Chip entry={requests[0]} />}
      {requests.length > 1 && <span className={styles.more} aria-hidden="true" />}
    </td>
  );
};

/**
 * data: GET .../team-calendar response. month: "YYYY-MM"; onMonthChange(key).
 * filters: extra toolbar content (e.g. a department picker).
 */
const TeamCalendarGrid = ({ data, loading, error, onRetry, month, onMonthChange, filters, emptyText }) => {
  const today = data?.today || null;
  const byPerson = useMemo(() => {
    const map = {};
    (data?.people || []).forEach((p) => {
      map[p.employee_id] = Object.fromEntries(p.days.map((d) => [d.date, d.entries]));
    });
    return map;
  }, [data]);

  const nav = (
    <div className={styles.nav}>
      <IconButton icon={ChevronLeft} label="Previous month" size="sm" variant="secondary"
        onClick={() => onMonthChange(shiftMonth(month, -1))} />
      <span className={styles.month}>{monthLabel(month)}</span>
      <IconButton icon={ChevronRight} label="Next month" size="sm" variant="secondary"
        onClick={() => onMonthChange(shiftMonth(month, 1))} />
      {month !== monthKey() && (
        <Button size="sm" variant="ghost" onClick={() => onMonthChange(monthKey())}>Today</Button>
      )}
    </div>
  );

  let body;
  if (error) {
    body = (
      <div className={styles.body}>
        <Alert tone="danger" title="Could not load the calendar"
          action={onRetry ? <Button size="sm" onClick={onRetry}>Retry</Button> : null}>{error}</Alert>
      </div>
    );
  } else if (loading && !data) {
    body = <div className={styles.body}><Skeleton variant="rect" height={220} /></div>;
  } else if (!data?.people?.length) {
    body = <EmptyState icon={CalendarDays} title="Nobody to show" text={emptyText || "No employees match."} />;
  } else {
    body = (
      <div className={styles.scroll}>
        <table className={styles.grid} aria-busy={loading || undefined}>
          <caption className="sr-only">Team calendar for {monthLabel(month)}</caption>
          <thead>
            <tr>
              <th scope="col" className={styles.nameHead}>Employee</th>
              {data.days.map((day) => (
                <th key={day.date} scope="col" className={cx(styles.dayHead, day.date === today && styles.todayHead)}>
                  <span className={styles.weekday}>{day.weekday.slice(0, 2)}</span>
                  <span>{dayNumber(day.date)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.people.map((person) => (
              <tr key={person.employee_id}>
                <th scope="row" className={styles.name}>
                  <span className={styles.person} title={person.name}>{person.name}</span>
                  <span className={styles.meta}>
                    {[person.employee_code, person.department].filter(Boolean).join(" · ")}
                  </span>
                </th>
                {data.days.map((day) => (
                  <Cell key={day.date} person={person} day={day} today={day.date === today}
                    entries={byPerson[person.employee_id]?.[day.date] || []} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <Card padding="none" className={styles.card}>
      <Toolbar inset actions={nav}>{filters}</Toolbar>
      {body}
      <Legend />
    </Card>
  );
};

export default TeamCalendarGrid;
