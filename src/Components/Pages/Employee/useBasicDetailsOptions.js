// Select options for the Basic Details step (moved unchanged out of BasicDetails.js).
import { useMemo } from "react";
import {
  ADD_NEW_DEPARTMENT_VALUE, ADD_NEW_DESIGNATION_VALUE, ADD_NEW_LOCATION_VALUE, NO_ITEMS_MESSAGE_VALUE,
  SELECT_DEPT_FIRST_VALUE,
} from "./employeeFormOptions";

const useBasicDetailsOptions = ({ data, employees, locations, departments, designations }) => {
  // Active employees other than this one; a current manager who has since
  // become inactive stays listed so the saved value still shows.
  const managerOptions = useMemo(() => {
    const selfCode = (data?.employeeId || "").toUpperCase();
    const currentId = data?.reportingManagerId ? String(data.reportingManagerId) : "";
    return (employees || [])
      .filter(
        (emp) =>
          (emp.employeeId || "").toUpperCase() !== selfCode && (emp.status === "Active" || String(emp.id) === currentId)
      )
      .map((emp) => ({
        value: String(emp.id),
        label: `${[emp.firstName, emp.lastName].filter(Boolean).join(" ")} (${emp.employeeId})`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [employees, data?.employeeId, data?.reportingManagerId]);

  const selectedDepartmentId = useMemo(() => {
    const selectedDept = departments.find((d) => d.name === data?.department);
    return selectedDept ? selectedDept.id : null;
  }, [data?.department, departments]);

  const locationOptions = useMemo(() => {
    const baseOptions =
      !locations || locations.length === 0
        ? [{ value: NO_ITEMS_MESSAGE_VALUE, label: "No locations added yet", isDisabled: true }]
        : locations.map((loc) => ({ value: loc.name, label: loc.name }));
    // An existing/imported employee's location may not be in this list yet.
    if (data?.workLocation && !baseOptions.some((option) => option.value === data.workLocation)) {
      baseOptions.push({ value: data.workLocation, label: data.workLocation });
    }
    return [...baseOptions, { value: ADD_NEW_LOCATION_VALUE, label: "+ Add New Location" }];
  }, [locations, data?.workLocation]);

  const departmentOptions = useMemo(() => {
    const baseOptions =
      !departments || departments.length === 0
        ? [{ value: NO_ITEMS_MESSAGE_VALUE, label: "No departments added yet", isDisabled: true }]
        : departments.map((dep) => ({ value: dep.name, label: `${dep.name} (${dep.code})` }));
    return [...baseOptions, { value: ADD_NEW_DEPARTMENT_VALUE, label: "+ Add New Department" }];
  }, [departments]);

  const designationOptions = useMemo(() => {
    if (!selectedDepartmentId) {
      return [{ value: SELECT_DEPT_FIRST_VALUE, label: "Select Department First", isDisabled: true }];
    }
    const filtered = designations.filter((des) => des.departmentId === selectedDepartmentId);
    const baseOptions =
      filtered.length === 0
        ? [{ value: NO_ITEMS_MESSAGE_VALUE, label: "No designations for this dept", isDisabled: true }]
        : filtered.map((des) => ({ value: des.name, label: des.name }));
    return [...baseOptions, { value: ADD_NEW_DESIGNATION_VALUE, label: "+ Add New Designation" }];
  }, [selectedDepartmentId, designations]);

  return { managerOptions, selectedDepartmentId, locationOptions, departmentOptions, designationOptions };
};

export default useBasicDetailsOptions;
