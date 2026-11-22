// Columns of the salary-structure assignment table.
import React from "react";
import { Badge, Button, Checkbox, NumberInput, StatusPill, formatNumber } from "../../../ui";
import styles from "./SalaryStructureAssignment.module.css";

const TYPE_TONES = { Earning: "success", Deduction: "danger", Reimbursement: "info" };

export const buildStructureColumns = ({ assignmentFor, selected, toggle, overrides, setOverride, savingCode, onEnd }) => [
  {
    key: "select",
    header: "",
    width: 40,
    render: (c) =>
      assignmentFor(c) ? null : (
        <Checkbox checked={Boolean(selected[c.id])} onChange={() => toggle(c.id)} aria-label={`Select ${c.name}`} />
      ),
  },
  {
    key: "name",
    header: "Component",
    minWidth: 160,
    render: (c) => (
      <span className={styles.nameCell}>
        <span className={styles.name}>{c.name}</span>
        <span className={styles.code}>{c.code}</span>
      </span>
    ),
  },
  { key: "componentType", header: "Type", render: (c) => <Badge size="sm" tone={TYPE_TONES[c.componentType] || "neutral"}>{c.componentType}</Badge> },
  { key: "value", header: "Default value", align: "right", render: (c) => (c.value === null || c.value === undefined ? "-" : formatNumber(c.value)) },
  {
    key: "override",
    header: "Override",
    minWidth: 120,
    render: (c) => {
      const assignment = assignmentFor(c);
      if (assignment) return assignment.valueOverride ?? <span className={styles.muted}>None</span>;
      return (
        <NumberInput
          size="sm" step="0.01" placeholder="Optional" aria-label={`Override for ${c.name}`}
          value={overrides[c.id] ?? ""} onChange={(e) => setOverride(c.id, e.target.value)}
        />
      );
    },
  },
  { key: "status", header: "Status", render: (c) => <StatusPill size="sm" status={assignmentFor(c) ? "Active" : "Inactive"} label={assignmentFor(c) ? "Assigned" : "Not assigned"} tone={assignmentFor(c) ? "success" : "neutral"} /> },
  {
    key: "action",
    header: "",
    align: "right",
    render: (c) => {
      const assignment = assignmentFor(c);
      return assignment ? (
        <Button size="sm" variant="ghost" loading={savingCode === c.code} onClick={() => onEnd(assignment, c)}>End</Button>
      ) : null;
    },
  },
];
