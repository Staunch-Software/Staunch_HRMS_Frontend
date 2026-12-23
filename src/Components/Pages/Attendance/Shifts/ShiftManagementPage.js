import React, { useEffect, useState } from "react";
import moment from "moment";
import { Alert, Button, Page, PageHeader } from "../../../../ui";
import { apiGet } from "../../../../services/apiClient";
import ShiftDefinitionList from "./ShiftDefinitionList";
import ShiftRosterCalendar from "./ShiftRosterCalendar";
import styles from "./ShiftManagement.module.css";

export default function ShiftManagementPage() {
  const [date, navigate] = useState(() => moment().format("YYYY-MM-DD"));
  const [view, setView] = useState(() => window.innerWidth < 680 ? "list" : "month");
  const month = date.slice(0, 7);
  const [revision, reload] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [employee, selectEmployee] = useState(null);

  const span = view === "year" ? "&span=year" + (employee ? "&employee_id=" + employee : "")
    : ["day", "week"].includes(view) ? "&span=grid" : "";
  const endpoint = "/shifts?month=" + month + span;

  useEffect(() => {
    let active = true;
    setError("");
    apiGet(endpoint)
      .then(result => { if (active) setData({ endpoint, result }); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [endpoint, revision]);

  function refresh(nextDate, notice = "") {
    setMessage(notice);
    setData(null);
    navigate(nextDate);
    reload(n => n + 1);
  }

  return <Page>
    <PageHeader title="Shift management"
      subtitle="Set working hours and assign employees to dates. Use Week or Day to see overnight shifts across dates." />
    {message && <Alert tone="success" onClose={() => setMessage("")}>{message}</Alert>}
    {error ? <Alert tone="danger" action={<Button onClick={() => refresh(date)}>Retry</Button>}>{error}</Alert>
      : data?.endpoint !== endpoint ? <p role="status">Loading roster…</p>
      : <div className={styles.shiftSections}>
        <ShiftDefinitionList shifts={data.result.shifts} onSaved={notice => refresh(date, notice)} />
        <ShiftRosterCalendar {...data.result} date={date} navigate={navigate} view={view} setView={setView} refresh={refresh}
          employee={employee} selectEmployee={selectEmployee} />
      </div>}
  </Page>;
}
