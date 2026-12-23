import React, { useEffect, useState } from "react";
import { Alert, Button, Card, TextInput } from "../../ui";
import { apiGet } from "../../services/apiClient";
import styles from "./Portal.module.css";

export default function MyShifts({ attendanceMonth }) {
  const [month, setMonth] = useState(attendanceMonth);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setRows(null);
    setError("");
    apiGet("/me/shifts?month=" + month)
      .then(items => { if (active) setRows(items); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [month, attempt]);

  return <Card title="My shifts" subtitle="Scheduled hours by start date"
    actions={<TextInput type="month" size="sm" aria-label="Roster month" className={styles.month}
      value={month} onChange={e => e.target.value && setMonth(e.target.value)} />}>
    {error ? <Alert tone="danger" action={<Button size="sm" onClick={() => retry(n => n + 1)}>Retry</Button>}>{error}</Alert>
      : !rows ? <p role="status">Loading shifts…</p>
      : !rows.length ? <span className={styles.muted}>No shifts assigned for this month.</span>
      : <ul className={styles.myShifts}>
        {rows.map(row => <li key={row.work_date}>
          <time dateTime={row.work_date}>{new Date(row.work_date + "T00:00:00").toLocaleDateString("en-GB",
            { weekday: "short", day: "numeric", month: "short" })}</time>
          <strong style={{ borderColor: row.color }}>{row.name}</strong>
          <span>{row.start_time} – {row.end_time}{row.end_time < row.start_time && " (next day)"}</span>
        </li>)}
      </ul>}
  </Card>;
}
