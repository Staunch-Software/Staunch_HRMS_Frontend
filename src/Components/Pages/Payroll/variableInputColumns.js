import React from "react";
import { NumberInput, TextInput } from "../../../ui";
import styles from "./VariableInputsForm.module.css";

export const employeeName = (emp) => `${emp.firstName} ${emp.lastName || ""}`.trim();

const numberColumn = (key, header, { getRow, updateRow, disabled }) => ({
  key,
  header,
  width: 110,
  render: (emp) => (
    <div className={styles.numberField}>
      <NumberInput
        size="sm"
        value={getRow(emp.id)[key]}
        disabled={disabled}
        aria-label={`${header} for ${employeeName(emp)}`}
        onChange={(e) => updateRow(emp.id, key, e.target.value)}
      />
    </div>
  ),
});

const pairColumn = (prefix, header, placeholder, { getRow, updateRow, disabled }) => ({
  key: prefix,
  header,
  render: (emp) => {
    const row = getRow(emp.id);
    const name = employeeName(emp);
    return (
      <div className={styles.pair}>
        <div className={styles.codeField}>
          <TextInput
            size="sm"
            placeholder={placeholder}
            value={row[`${prefix}Code`]}
            disabled={disabled}
            aria-label={`${header} code for ${name}`}
            onChange={(e) => updateRow(emp.id, `${prefix}Code`, e.target.value.toUpperCase())}
          />
        </div>
        <div className={styles.amountField}>
          <NumberInput
            size="sm"
            prefix="₹"
            placeholder="Amount"
            value={row[`${prefix}Amount`]}
            disabled={disabled}
            aria-label={`${header} amount for ${name}`}
            onChange={(e) => updateRow(emp.id, `${prefix}Amount`, e.target.value)}
          />
        </div>
      </div>
    );
  },
});

export const buildVariableInputColumns = (ctx) => [
  {
    key: "employee",
    header: "Employee",
    sortable: true,
    sortValue: employeeName,
    render: (emp) => (
      <span className={styles.employee}>
        <span className={styles.employeeName}>{employeeName(emp)}</span>
        <span className={styles.employeeCode}>{emp.employeeId}</span>
      </span>
    ),
  },
  numberColumn("presentDays", "Present days", ctx),
  numberColumn("lopDays", "LOP days", ctx),
  numberColumn("overtimeHours", "OT hours", ctx),
  pairColumn("adHocEarning", "Ad-hoc earning", "e.g. TRAVEL_REIM", ctx),
  pairColumn("adHocDeduction", "Ad-hoc deduction", "e.g. CANTEEN", ctx),
];
