// DataTable columns for the salary component list.
import React from "react";
import { formatCalculationMethod } from "../../../../services/payrollApiService";
import { Badge, StatusPill } from "../../../../ui";
import styles from "./SalaryComponents.module.css";

const TYPE_TONES = { Earning: "success", Deduction: "warning", Reimbursement: "info" };

const taxableText = (comp) => (comp.componentType === "Deduction" ? "N/A" : comp.isTaxable ?? "N/A");

const componentColumns = [
  {
    key: "name",
    header: "Component",
    sortable: true,
    minWidth: 180,
    render: (comp) => (
      <span className={styles.nameCell}>
        <span className={styles.name}>{comp.name}</span>
        <span className={styles.code}>{comp.code}</span>
      </span>
    ),
  },
  {
    key: "componentType",
    header: "Type",
    sortable: true,
    render: (comp) => <Badge tone={TYPE_TONES[comp.componentType] || "neutral"}>{comp.componentType}</Badge>,
  },
  {
    key: "calculation",
    header: "Calculation / basis",
    minWidth: 160,
    render: (comp) => <span className={styles.calc}>{formatCalculationMethod(comp)}</span>,
  },
  { key: "isTaxable", header: "Taxable", render: taxableText },
  {
    key: "status",
    header: "Status",
    sortable: true,
    sortValue: (comp) => (comp.status ? 0 : 1),
    render: (comp) => <StatusPill status={comp.status ? "Active" : "Inactive"} />,
  },
];

export default componentColumns;
