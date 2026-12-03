// Team leave calendar: a manager's team (me) and HR's view of everyone (hr).
import { apiGet } from "./apiClient";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const teamCalendarApiService = {
  me: ({ month, from, to } = {}) => apiGet(`/me/team-calendar${query({ month, from, to })}`),
  hr: ({ month, from, to, departmentId, sameDepartmentAs } = {}) =>
    apiGet(`/leave/team-calendar${query({ month, from, to, department_id: departmentId, same_department_as: sameDepartmentAs })}`),
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const monthKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export const shiftMonth = (key, delta) => {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
};

export const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
    "November", "December"][m - 1]} ${y}`;
};

const shortDay = (iso) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`;
};

const nextDay = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return `${monthKey(d)}-${String(d.getDate()).padStart(2, "0")}`;
};

const spans = (dates) => {
  const out = [];
  [...new Set(dates)].sort().forEach((iso) => {
    const last = out[out.length - 1];
    if (last && nextDay(last.to) === iso) last.to = iso;
    else out.push({ from: iso, to: iso });
  });
  return out.map((s) => (s.from === s.to ? shortDay(s.from) : `${shortDay(s.from)}-${shortDay(s.to)}`)).join(", ");
};

// People (other than excludeEmployeeId) with leave in the calendar data, as
// "Ravi (CL, 12 Nov, pending)". Weekly offs and holidays are left out.
export const awayList = (calendar, excludeEmployeeId) => {
  if (!calendar?.people) return [];
  const result = [];
  calendar.people.forEach((person) => {
    if (person.employee_id === excludeEmployeeId) return;
    const groups = {};
    person.days.forEach((day) => {
      day.entries
        .filter((e) => e.kind === "LEAVE")
        .forEach((e) => {
          const key = `${e.label}|${e.status}`;
          groups[key] = groups[key] || { label: e.label, status: e.status, dates: [] };
          groups[key].dates.push(day.date);
        });
    });
    Object.values(groups).forEach((g) => {
      const pending = g.status === "PENDING" ? ", pending" : "";
      result.push({ key: `${person.employee_id}-${g.label}-${g.status}`, text: `${person.name} (${g.label}, ${spans(g.dates)}${pending})` });
    });
  });
  return result;
};
