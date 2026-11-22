// Toolbar of the HR leave / permission queues.
import React from "react";
import { RefreshCw } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import Toolbar from "../../../ui/Toolbar";
import Select from "../../../ui/Select";
import DateInput from "../../../ui/DateInput";
import IconButton from "../../../ui/IconButton";
import { STATUS_FILTERS, employeeLabel } from "./LeaveShared";

const ApprovalFilters = ({ filters, onChange, employees, leaveTypes, onRefresh, loading }) => {
  const set = (key) => (value) => onChange((f) => ({ ...f, [key]: value ?? "" }));
  const employeeOptions = employees.map((e) => ({ value: e.id, label: employeeLabel(e) }));

  return (
    <Toolbar
      inset
      actions={<IconButton icon={RefreshCw} label="Refresh" variant="secondary" size="sm" onClick={onRefresh} disabled={loading} />}
    >
      <div className={styles.filter}>
        <Select size="sm" aria-label="Status" placeholder="All statuses" options={STATUS_FILTERS} value={filters.status}
          onChange={set("status")} isSearchable={false} />
      </div>
      <div className={styles.filterWide}>
        <Select size="sm" aria-label="Employee" placeholder="All employees" isClearable options={employeeOptions}
          value={filters.employee_id} onChange={set("employee_id")} />
      </div>
      {leaveTypes && (
        <div className={styles.filter}>
          <Select size="sm" aria-label="Leave type" placeholder="All types" isClearable
            options={leaveTypes.map((t) => ({ value: t.id, label: `${t.code} - ${t.name}` }))}
            value={filters.leave_type_id} onChange={set("leave_type_id")} />
        </div>
      )}
      <DateInput size="sm" className={styles.date} aria-label="From date" value={filters.date_from}
        onChange={(e) => set("date_from")(e.target.value)} />
      <DateInput size="sm" className={styles.date} aria-label="To date" value={filters.date_to}
        onChange={(e) => set("date_to")(e.target.value)} />
    </Toolbar>
  );
};

export default ApprovalFilters;
