import React, { useEffect, useState } from "react";
import { Calendar, momentLocalizer } from "react-big-calendar";
import { CalendarPlus, Trash2 } from "lucide-react";
import moment from "moment";
import { Alert, Button, Card, EmptyState, IconButton, Modal, Select } from "../../../../ui";
import { apiDelete, apiPostJson } from "../../../../services/apiClient";
import { RosterHeader, WeekStrip, YearGrid, shiftEvent } from "./RosterViews";
import { hours } from "./ShiftDefinitionList";
import "react-big-calendar/lib/css/react-big-calendar.css";
import styles from "./ShiftManagement.module.css";

const localizer = momentLocalizer(moment);
function useCompactCalendar() {
  const [compact, setCompact] = useState(() => window.innerWidth < 800);
  useEffect(() => {
    const update = () => setCompact(window.innerWidth < 800);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return compact;
}

const employeeLabel = e => e.name + " · " + e.code;

export default function ShiftRosterCalendar({ shifts, employees, assignments, daily, date, navigate, view, setView, refresh, employee, selectEmployee }) {
  const [hidden, setHidden] = useState([]);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [person, setPerson] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const compactWeek = useCompactCalendar() && view === "week";
  const displayView = compactWeek ? "day" : view;
  const anchor = moment(date);
  const timed = view === "day" || view === "week";
  const people = new Map(employees.map(e => [e.id, e]));
  const definitions = new Map(shifts.map(s => [s.id, s]));
  const options = employees.map(e => ({ value: e.id, label: employeeLabel(e), isDisabled: !e.active }));
  const selected = people.has(employee) ? employee : null;
  const events = assignments
    .filter(a => !hidden.includes(a.shift_id) && (!selected || selected === a.employee_id))
    .map(a => shiftEvent(a, definitions.get(a.shift_id), people.get(a.employee_id), timed));
  const start = anchor.clone().startOf(timed ? view : "month");
  const end = start.clone().add(1, timed ? view : "month");
  const count = view === "year" ? Object.values(daily || {}).reduce((a,b) => a + b, 0)
    : events.filter(e => e.start < end && e.end > start).length;
  const dayStart = anchor.clone().startOf("day");
  const dayEnd = dayStart.clone().add(1, "day");
  const firstHour = displayView === "day" ? events.reduce((hour, item) => {
    if (item.start >= dayEnd || item.end <= dayStart) return hour;
    return Math.min(hour, item.start < dayStart ? 0 : item.start.getHours());
  }, 24) : 24;
  const scrollHour = firstHour === 24 ? 7 : Math.max(0, firstHour - 2);
  function close() {
    if (saving) return;
    setEditing(false);
    setRemoving(null);
    setError("");
  }
  async function save(event) {
    event?.preventDefault();
    if (saving) return;
    const form = event && new FormData(event.currentTarget);
    setError("");
    setSaving(true);
    try {
      if (removing) {
        await apiDelete("/shifts/assignments/" + removing.id);
        refresh(date, "Assignment removed.");
      } else {
        const workDate = form.get("work_date");
        await apiPostJson("/shifts/assignments", {
          employee_id: person, shift_id: Number(form.get("shift_id")), work_date: workDate,
        });
        if (selected && person !== selected) selectEmployee(person);
        setHidden([]);
        refresh(workDate, "Shift assigned.");
      }
    } catch (err) {
      setSaving(false);
      setError(err.message);
    }
  }
  return <Card title="Employee roster"
    subtitle={count === 1 ? "1 assignment" : count + " assignments"}
    actions={<Button variant="primary" iconLeft={CalendarPlus} size="sm" disabled={!shifts.length || !employees.some(e => e.active)}
      onClick={() => { setPerson(people.get(selected)?.active ? selected : null); setEditing(true); }}>Assign shift</Button>}>
    <RosterHeader {...{anchor, navigate, view, setView}} />
    <Select aria-label="Filter roster by employee" options={options.map(({ value, label }) => ({ value, label }))}
      value={selected} onChange={selectEmployee} isClearable placeholder="All employees" />
    {view !== "year" && shifts.length > 1 && (
      <div className={styles.legend} role="group" aria-label="Visible shifts">
        {shifts.map(shift => <label key={shift.id}>
          <input type="checkbox" style={{ accentColor: shift.color }}
            checked={!hidden.includes(shift.id)} aria-label={"Show " + shift.name}
            onChange={event => setHidden(event.target.checked
              ? hidden.filter(id => id !== shift.id) : [...hidden, shift.id])} />
          <span>{shift.name}</span>
        </label>)}
        {hidden.length > 0 && <Button variant="link" size="sm" onClick={() => setHidden([])}>Show all shifts</Button>}
      </div>
    )}
    {view === "year" ? <YearGrid anchor={anchor} daily={daily || {}} onOpen={day => {
      navigate(day); setView("month");
    }} /> : view === "list" ? <div className={styles.agenda}>
      {!events.length && <EmptyState title={hidden.length ? "No matching shifts" : "No assignments this month"} text="Check the filters or choose a different month." />}
      {events.map(item => <div key={item.id} className={styles.shiftItem}>
        <time dateTime={item.day}>{moment(item.day).format("DD MMM")}</time>
        <span className={styles.dot} style={{ background: item.shift.color }} />
        <div className={styles.name}><strong>{item.label}</strong><span>{item.shift.name} · {hours(item.shift)}</span></div>
        <IconButton label={"Remove " + item.title} icon={Trash2} onClick={() => setRemoving(item)} />
      </div>)}
    </div> : <>
      {compactWeek && <WeekStrip anchor={anchor} events={events} navigate={navigate} />}
      <div className={styles.calendar} data-view={displayView}>
      <Calendar key={displayView === "day" ? date : displayView} localizer={localizer} toolbar={false} events={events} views={["day","week","month"]}
        view={displayView} onView={setView} date={anchor.toDate()} showMultiDayTimes
        dayLayoutAlgorithm="no-overlap" scrollToTime={dayStart.hour(scrollHour).toDate()}
        onNavigate={day => navigate(moment(day).format("YYYY-MM-DD"))}
        onDrillDown={day => { navigate(moment(day).format("YYYY-MM-DD")); setView("day"); }}
        onSelectEvent={setRemoving} onKeyPressEvent={(item, e) => { if (e.key === "Enter") setRemoving(item); }}
        onShowMore={(_, day) => { navigate(moment(day).format("YYYY-MM-DD")); setView("day"); }} doShowMoreDrillDown={false}
        tooltipAccessor={item => item.label + " · " + item.shift.name + " · " + hours(item.shift)}
        eventPropGetter={item => ({ style: { "--shift": item.shift.color } })} />
      </div>
    </>}
    <Modal open={editing} title="Assign shift" onClose={close} size="sm"
      footer={<><Button disabled={saving} onClick={close}>Cancel</Button>
      <Button variant="primary" loading={saving} disabled={!person} type="submit" form="assignment-form">Save assignment</Button></>}>
      <form id="assignment-form" className={styles.form} onSubmit={save}>
        {error && <Alert tone="danger">{error}</Alert>}
        <label htmlFor="roster-employee">Employee</label>
        <Select inputId="roster-employee" options={options} onChange={setPerson} value={person} placeholder="Search by name or code" />
        <label>Shift<select name="shift_id" required defaultValue="">
          <option value="" disabled>Choose a shift</option>
          {shifts.map(s => <option key={s.id} value={s.id}>{s.name} · {hours(s)}</option>)}
        </select></label>
        <label>Start date<input type="date" name="work_date" required
          defaultValue={date} /></label>
      </form>
    </Modal>
    <Modal open={!!removing} title="Shift assignment" onClose={close} size="sm"
      footer={<><Button disabled={saving} onClick={close}>Close</Button>
        <Button variant="danger" loading={saving} onClick={() => save()}>Remove assignment</Button></>}>
      {error && <Alert tone="danger">{error}</Alert>}
      {removing && <><strong>{removing.label}</strong><p>{moment(removing.day).format("ddd, D MMM YYYY")}</p>
        <p>{removing.shift.name} · {hours(removing.shift)}</p></>}
    </Modal>
  </Card>;
}
