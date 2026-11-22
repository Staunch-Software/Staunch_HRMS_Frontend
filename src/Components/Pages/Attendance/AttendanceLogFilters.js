// Toolbar above the attendance log: date range, employee search, status and department.
import React from "react";
import { X } from "lucide-react";
import styles from "./AttendanceLogContent.module.css";
import Toolbar, { SearchInput } from "../../../ui/Toolbar";
import DateInput from "../../../ui/DateInput";
import Select from "../../../ui/Select";
import Button from "../../../ui/Button";
import { STATUS_FILTERS } from "./attendanceLogUtils";

export const EMPTY_FILTERS = { status: "", department: "", employee: "" };

const AttendanceLogFilters = ({ dateFrom, dateTo, maxDate, onDateFrom, onDateTo, filters, onChange, departmentOptions }) => {
  const set = (key) => (value) => onChange({ ...filters, [key]: value || "" });
  const active = Boolean(filters.status || filters.department || filters.employee);

  return (
    <Toolbar
      inset
      actions={
        active && (
          <Button variant="ghost" size="sm" iconLeft={X} onClick={() => onChange(EMPTY_FILTERS)}>
            Clear filters
          </Button>
        )
      }
    >
      <div className={styles.dateRange}>
        <DateInput size="sm" aria-label="From date" value={dateFrom} max={maxDate} onChange={(e) => onDateFrom(e.target.value)} />
        <span className={styles.rangeSep}>to</span>
        <DateInput size="sm" aria-label="To date" value={dateTo} onChange={(e) => onDateTo(e.target.value)} />
      </div>
      <SearchInput
        size="sm"
        width={220}
        value={filters.employee}
        onChange={set("employee")}
        placeholder="Employee ID or name"
      />
      <div className={styles.filterSelect}>
        <Select
          size="sm"
          aria-label="Status"
          placeholder="All statuses"
          isClearable
          isSearchable={false}
          options={STATUS_FILTERS}
          value={filters.status}
          onChange={set("status")}
        />
      </div>
      <div className={styles.filterSelect}>
        <Select
          size="sm"
          aria-label="Department"
          placeholder="All departments"
          isClearable
          options={departmentOptions.map((name) => ({ value: name, label: name }))}
          value={filters.department}
          onChange={set("department")}
        />
      </div>
    </Toolbar>
  );
};

export default AttendanceLogFilters;
