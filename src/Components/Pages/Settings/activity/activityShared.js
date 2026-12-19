// Shared pieces of the Activity history views (Settings page and employee drawer).
import React from "react";
import { Badge, Drawer, KeyValue, humanize } from "../../../../ui";
import styles from "./Activity.module.css";

export const CATEGORY_LABELS = {
  people: "People",
  leave: "Leave & requests",
  attendance: "Attendance",
  payroll: "Payroll",
  recruitment: "Recruitment",
  settings: "Settings",
  security: "Sign-in & access",
  other: "Other",
};

const CATEGORY_TONES = {
  people: "primary",
  leave: "info",
  attendance: "info",
  payroll: "success",
  recruitment: "primary",
  settings: "neutral",
  security: "warning",
  other: "neutral",
};

export const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

export const formatWhen = (iso) => {
  if (!iso) return "-";
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};

export const actionLabel = (action = "") => {
  const [entity, verb] = action.split(".");
  return `${humanize(entity || "")}: ${humanize(verb || "")}`.replace(/: $/, "");
};

export const CategoryBadge = ({ category }) => (
  <Badge tone={CATEGORY_TONES[category] || "neutral"} size="sm">{CATEGORY_LABELS[category] || humanize(category)}</Badge>
);

const isChange = (value) =>
  value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).every((k) => k === "from" || k === "to");

const show = (value) => {
  if (value === null || value === undefined || value === "") return <span className={styles.muted}>empty</span>;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

// details: {"field": {"from", "to"}} for changes, anything else as label / value.
export const ActivityChanges = ({ details }) => {
  if (!details || typeof details !== "object") return null;
  const entries = Object.entries(details);
  const changes = entries.filter(([, v]) => isChange(v));
  const other = entries.filter(([, v]) => !isChange(v) && v !== null && v !== undefined);
  return (
    <div className={styles.changes}>
      {changes.length > 0 && (
        <table className={styles.changeTable}>
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">From</th>
              <th scope="col">To</th>
            </tr>
          </thead>
          <tbody>
            {changes.map(([field, change]) => (
              <tr key={field}>
                <th scope="row">{humanize(field)}</th>
                <td>{show(change.from)}</td>
                <td>{show(change.to)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {other.length > 0 && (
        <KeyValue
          columns={1}
          layout="inline"
          items={other.map(([key, value]) => ({
            label: humanize(key),
            value: Array.isArray(value) ? value.join(", ") || "-" : show(value),
          }))}
        />
      )}
    </div>
  );
};

export const ActivityDetailsDrawer = ({ entry, onClose }) => (
  <Drawer open={!!entry} onClose={onClose} title="Activity details" subtitle={entry ? formatWhen(entry.created_at) : ""} size="lg">
    {entry && (
      <div className={styles.drawerBody}>
        <p className={styles.summary}>{entry.summary}</p>
        <KeyValue
          items={[
            { label: "User", value: entry.actor_username || "system" },
            { label: "Category", value: <CategoryBadge category={entry.category} /> },
            { label: "Action", value: actionLabel(entry.action) },
            { label: "Employee", value: entry.employee_name ? `${entry.employee_name} (${entry.employee_code})` : null },
            { label: "Record", value: [humanize(entry.entity_type), entry.entity_id].filter(Boolean).join(" #") },
            { label: "IP address", value: entry.ip_address },
          ]}
        />
        {entry.details ? (
          <section>
            <h3 className={styles.sectionTitle}>Details</h3>
            <ActivityChanges details={entry.details} />
          </section>
        ) : null}
      </div>
    )}
  </Drawer>
);
