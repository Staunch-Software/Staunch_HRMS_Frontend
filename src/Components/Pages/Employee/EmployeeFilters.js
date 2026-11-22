// Filter chips for the employee list (work location, department, designation, status).
import React, { useMemo } from "react";
import { Briefcase, Building2, CircleDot, MapPin } from "lucide-react";
import Button from "../../../ui/Button";
import { FilterSelect } from "../../Shared/FormLayout";

export const EMPTY_FILTERS = { workLocation: "", department: "", designation: "", status: "" };

export const hasFilters = (filters) => Object.values(filters).some(Boolean);

export const applyFilters = (employees, filters) =>
  employees.filter(
    (emp) =>
      (!filters.workLocation || emp.workLocation === filters.workLocation) &&
      (!filters.department || emp.department === filters.department) &&
      (!filters.designation || emp.designation === filters.designation) &&
      (!filters.status || emp.status === filters.status)
  );

const FIELDS = [
  { key: "workLocation", label: "Location", icon: MapPin },
  { key: "department", label: "Department", icon: Building2 },
  { key: "designation", label: "Designation", icon: Briefcase },
  { key: "status", label: "Status", icon: CircleDot },
];

const EmployeeFilters = ({ employees, filters, onChange }) => {
  const options = useMemo(() => {
    const sets = Object.fromEntries(FIELDS.map((f) => [f.key, new Set()]));
    employees.forEach((emp) => {
      FIELDS.forEach((f) => {
        if (emp[f.key]) sets[f.key].add(emp[f.key]);
      });
    });
    return Object.fromEntries(
      FIELDS.map((f) => [f.key, Array.from(sets[f.key]).sort().map((v) => ({ value: v, label: v }))])
    );
  }, [employees]);

  return (
    <>
      {FIELDS.map((f) => (
        <FilterSelect
          key={f.key}
          label={f.label}
          icon={f.icon}
          value={filters[f.key]}
          options={options[f.key]}
          onChange={(value) => onChange({ ...filters, [f.key]: value })}
        />
      ))}
      {hasFilters(filters) && (
        <Button variant="link" size="sm" onClick={() => onChange(EMPTY_FILTERS)}>
          Clear filters
        </Button>
      )}
    </>
  );
};

export default EmployeeFilters;
