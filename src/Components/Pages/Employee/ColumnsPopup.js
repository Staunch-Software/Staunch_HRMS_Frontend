// Column picker for the employee list: exactly MAX_COLUMNS optional columns are shown.
import React, { useEffect, useState } from "react";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import Checkbox from "../../../ui/Checkbox";
import styles from "./EmployeeList.module.css";

export const EMPLOYEE_COLUMNS = [
  { key: "dateOfJoining", label: "Date of Joining" },
  { key: "workEmail", label: "Work Email" },
  { key: "mobileNumber", label: "Mobile Number" },
  { key: "gender", label: "Gender" },
  { key: "workLocation", label: "Work Location" },
  { key: "designation", label: "Designation" },
  { key: "department", label: "Department" },
  { key: "basicSalary", label: "Basic Salary" },
  { key: "personalEmail", label: "Personal Email" },
  { key: "bankName", label: "Bank Name" },
  { key: "employmentType", label: "Employment Type" },
  { key: "client", label: "Client" },
  { key: "clientBranch", label: "Client Branch" },
  { key: "pfApplicable", label: "PF Applicable" },
  { key: "esiApplicable", label: "ESI Applicable" },
  { key: "dateOfBirth", label: "Date of Birth" },
  { key: "bloodGroup", label: "Blood Group" },
  { key: "status", label: "Status" },
  { key: "action", label: "Action" },
];

export const COLUMN_LABELS = Object.fromEntries(EMPLOYEE_COLUMNS.map((col) => [col.key, col.label]));

const MAX_COLUMNS = 4;

const ColumnsPopup = ({ isOpen, onClose, onSave, currentSelectedColumns }) => {
  const [tempSelection, setTempSelection] = useState(new Set());

  useEffect(() => {
    if (isOpen) setTempSelection(new Set(currentSelectedColumns));
  }, [isOpen, currentSelectedColumns]);

  const toggle = (key, checked) => {
    setTempSelection((prev) => {
      const next = new Set(prev);
      if (checked) {
        if (prev.size >= MAX_COLUMNS) return prev;
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const canSave = tempSelection.size === MAX_COLUMNS;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Choose columns"
      subtitle={`Pick exactly ${MAX_COLUMNS} columns to show next to the employee name.`}
      footer={
        <>
          <span className={styles.columnCount}>
            {tempSelection.size} of {MAX_COLUMNS} selected
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave(Array.from(tempSelection))} disabled={!canSave}>
            Apply
          </Button>
        </>
      }
    >
      <div className={styles.columnGrid}>
        {EMPLOYEE_COLUMNS.map((col) => {
          const checked = tempSelection.has(col.key);
          return (
            <Checkbox
              key={col.key}
              label={col.label}
              checked={checked}
              disabled={!checked && tempSelection.size >= MAX_COLUMNS}
              onChange={(e) => toggle(col.key, e.target.checked)}
            />
          );
        })}
      </div>
    </Modal>
  );
};

export default ColumnsPopup;
