// DataTable columns for the Employee Logins page.
import React from "react";
import { Badge, Checkbox, StatusPill } from "../../../ui";
import styles from "./EmployeeLoginsPage.module.css";

export const isActiveEmployee = (row) => (row.employee_status || "").toLowerCase() === "active";
export const canCreateLogin = (row) => !row.has_login && isActiveEmployee(row);

const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString("en-IN") : "");

const LoginBadge = ({ row }) => {
  if (!row.has_login) return <Badge tone="neutral" size="sm">No login</Badge>;
  if (!row.login_enabled) return <Badge tone="danger" size="sm" dot>Disabled</Badge>;
  return (
    <span className={styles.badges}>
      <Badge tone="success" size="sm" dot>Enabled</Badge>
      {row.locked && (
        <Badge tone="warning" size="sm" title={row.locked_until ? `Locked until ${formatDateTime(row.locked_until)}` : undefined}>
          Locked
        </Badge>
      )}
    </span>
  );
};

const muted = (text = "-") => <span className={styles.muted}>{text}</span>;

export const buildLoginColumns = ({ selected, toggleRow, allVisibleSelected, someVisibleSelected, selectableCount, toggleAllVisible }) => [
  {
    key: "select",
    width: 44,
    header: (
      <Checkbox
        aria-label="Select all without a login"
        checked={allVisibleSelected}
        indeterminate={!allVisibleSelected && someVisibleSelected}
        disabled={selectableCount === 0}
        onChange={toggleAllVisible}
      />
    ),
    render: (row) => (
      <Checkbox
        aria-label={`Select ${row.employee_code}`}
        disabled={!canCreateLogin(row)}
        checked={selected.has(row.employee_id)}
        onChange={() => toggleRow(row.employee_id)}
      />
    ),
  },
  {
    key: "name",
    header: "Employee",
    sortable: true,
    minWidth: 180,
    render: (row) => (
      <span className={styles.stacked}>
        <span className={styles.name}>{row.name}</span>
        <span className={styles.code}>{row.employee_code}</span>
      </span>
    ),
  },
  {
    key: "department",
    header: "Department",
    sortable: true,
    render: (row) => (
      <span className={styles.stacked}>
        <span>{row.department || muted()}</span>
        {row.designation && <span className={styles.secondary}>{row.designation}</span>}
      </span>
    ),
  },
  {
    key: "employee_status",
    header: "Status",
    sortable: true,
    render: (row) => (row.employee_status ? <StatusPill status={row.employee_status} size="sm" /> : muted()),
  },
  { key: "login", header: "Login", sortable: true, sortValue: (row) => (!row.has_login ? 0 : row.login_enabled ? 2 : 1), render: (row) => <LoginBadge row={row} /> },
  {
    key: "password",
    header: "Password",
    render: (row) =>
      row.has_login && row.must_change_password ? (
        <Badge tone="warning" size="sm">Temporary</Badge>
      ) : row.has_login ? (
        <span className={styles.nowrap}>Set by employee</span>
      ) : (
        muted()
      ),
  },
  {
    key: "last_login_at",
    header: "Last login",
    sortable: true,
    render: (row) => (row.last_login_at ? <span className={styles.nowrap}>{formatDateTime(row.last_login_at)}</span> : muted("Never")),
  },
];
