// DataTable columns for the employee list.
import React from "react";
import Avatar from "../../../ui/Avatar";
import { StatusPill } from "../../../ui/Badge";
import { formatCurrency, formatDate } from "../../../ui/format";
import { COLUMN_LABELS } from "./ColumnsPopup";
import styles from "./EmployeeList.module.css";

export const formatName = (emp) =>
  `${emp.firstName || ""}${emp.middleName ? " " + emp.middleName : ""} ${emp.lastName || ""}`.trim();

export const employeeKey = (emp) => emp.id || emp.employeeId;

const yesNo = (value) => (value === true ? "Yes" : value === false ? "No" : "-");

const renderCell = (emp, key) => {
  const value = emp[key];
  switch (key) {
    case "status":
      if (value === "Active" && emp.paySetupPending)
        return <StatusPill status="Pending" label="Pay setup pending" tone="warning" size="sm" />;
      return value ? <StatusPill status={value} size="sm" /> : "-";
    case "pfApplicable":
    case "esiApplicable":
      return yesNo(value);
    case "dateOfBirth":
    case "dateOfJoining":
      return value ? formatDate(value) : "-";
    case "basicSalary": {
      const amount = parseFloat(value);
      return Number.isNaN(amount) ? value || "-" : formatCurrency(amount);
    }
    default:
      return value || "-";
  }
};

const sortValue = (key) => (emp) => {
  const value = emp[key];
  if (key === "basicSalary") return Number(value) || 0;
  return value === null || value === undefined ? "" : String(value).toLowerCase();
};

const employeeColumn = {
  key: "employee",
  header: "Employee",
  sortable: true,
  minWidth: 220,
  sortValue: (emp) => formatName(emp).toLowerCase(),
  render: (emp) => {
    const name = formatName(emp);
    return (
      <span className={styles.person}>
        <Avatar name={name || emp.employeeId || "?"} src={emp.profilePictureUrl || undefined} size="md" />
        <span className={styles.personText}>
          <span className={styles.personName}>{name || "Unnamed employee"}</span>
          <span className={styles.personId}>{emp.employeeId || employeeKey(emp) || "-"}</span>
        </span>
      </span>
    );
  },
};

// The "action" column key is rendered as DataTable row actions, not a data column.
export const buildColumns = (selectedColumns) => [
  employeeColumn,
  ...selectedColumns
    .filter((key) => key !== "action")
    .map((key) => ({
      key,
      header: COLUMN_LABELS[key] || key,
      sortable: true,
      sortValue: sortValue(key),
      align: key === "basicSalary" ? "right" : undefined,
      render: (emp) => renderCell(emp, key),
    })),
];
