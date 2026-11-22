// Designations list (/app/organisation/designations).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, Building2, CircleDot, Plus, Trash2 } from "lucide-react";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { Button, Card, DataTable, SearchInput, StatusPill, Toolbar, useToast } from "../../../ui";
import { FilterSelect } from "../../Shared/FormLayout";
import useConfirm from "../../Shared/useConfirm";
import OrgRowActions from "../Organisation/OrgRowActions";
import styles from "../Organisation/Organisation.module.css";

const EMPTY_FILTERS = { departmentId: "", name: "", status: "" };
const STATUS_OPTIONS = [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }];
const byLabel = (a, b) => a.label.localeCompare(b.label);

const COLUMNS = [
  { key: "departmentName", header: "Department", sortable: true },
  { key: "name", header: "Designation", sortable: true, render: (d) => <span className={styles.name}>{d.name ?? "N/A"}</span> },
  { key: "employeeCount", header: "Employees", align: "right", sortable: true, render: (d) => d.employeeCount ?? 0 },
  { key: "status", header: "Status", sortable: true, render: (d) => (d.status ? <StatusPill status={d.status} size="sm" /> : "-") },
];

// Employees whose department code and designation name match this designation.
const countEmployees = (employees, deptCode, desName) =>
  employees.filter(
    (emp) => emp.departmentCode?.toUpperCase() === deptCode?.toUpperCase() && emp.designation?.toLowerCase() === desName?.toLowerCase()
  ).length;

const DesignationList = () => {
  const { departments, designations, updateDesignationStatus, deleteDesignation } = useDepartments();
  const { employees } = useEmployees();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [selectedDesIds, setSelectedDesIds] = useState([]);

  const rows = useMemo(() => {
    const employeeList = Array.isArray(employees) ? employees : [];
    const departmentMap = new Map((departments || []).map((dept) => [dept.id, dept]));
    const term = search.trim().toLowerCase();
    return (designations || [])
      .map((des) => {
        const department = departmentMap.get(des.departmentId);
        return {
          ...des,
          employeeCount: countEmployees(employeeList, department ? department.code : null, des.name),
          departmentName: department ? `${department.name} (${department.code})` : "Unknown Dept.",
        };
      })
      .filter(
        (des) =>
          (!activeFilters.status || des.status === activeFilters.status) &&
          (!activeFilters.name || des.name.toLowerCase().includes(activeFilters.name.toLowerCase())) &&
          (!activeFilters.departmentId || des.departmentId === activeFilters.departmentId) &&
          (!term || [des.name, des.departmentName].some((v) => v && v.toLowerCase().includes(term)))
      )
      .sort((a, b) => a.departmentName.localeCompare(b.departmentName) || a.name.localeCompare(b.name));
  }, [designations, departments, employees, activeFilters, search]);

  useEffect(() => {
    setSelectedDesIds([]);
  }, [activeFilters, rows]);

  const departmentOptions = useMemo(
    () => (departments || []).map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })).sort(byLabel),
    [departments]
  );
  const nameOptions = useMemo(
    () => Array.from(new Set((designations || []).map((d) => d.name))).map((n) => ({ value: n, label: n })).sort(byLabel),
    [designations]
  );

  const handleStatus = useCallback(
    (des, newStatus) => {
      updateDesignationStatus(des.id, newStatus);
      toast.success(`${des.name} set as ${newStatus.toLowerCase()}.`);
    },
    [updateDesignationStatus, toast]
  );

  const handleDelete = useCallback(
    async (des) => {
      const dept = (departments || []).find((d) => d.id === des.departmentId);
      const assigned = countEmployees(employees || [], dept?.code, des.name);
      if (assigned > 0) {
        toast.error(`It currently has ${assigned} employee(s) assigned.`, `Cannot delete "${des.name}"`);
        return;
      }
      const ok = await confirm({
        title: "Delete designation?",
        message: `${des.name} (${des.departmentName}) will be removed. This cannot be undone.`,
        confirmLabel: "Delete designation",
        danger: true,
      });
      if (!ok) return;
      if (typeof deleteDesignation !== "function") {
        toast.error(`Deletion for Designation ID ${des.id} not implemented.`);
        return;
      }
      deleteDesignation(des.id)
        .then(() => toast.success(`${des.name} was deleted.`))
        .catch((err) => toast.error(err.message || "The designation could not be deleted.", "Delete failed"));
    },
    [confirm, deleteDesignation, departments, employees, toast]
  );

  const setFilter = (key) => (value) => setActiveFilters((prev) => ({ ...prev, [key]: value }));
  const anyFilter = Object.values(activeFilters).some(Boolean);
  const filtering = anyFilter || Boolean(search.trim());
  const total = (designations || []).length;

  return (
    <Card
      padding="none"
      title="Designations"
      subtitle={`${total} designation${total === 1 ? "" : "s"} across all departments`}
      actions={<Button variant="primary" iconLeft={Plus} to="/app/organisation/designations/add">Add designation</Button>}
    >
      <Toolbar
        inset
        actions={
          selectedDesIds.length > 0 && (
            <Button size="sm" iconLeft={Trash2} disabled title="Bulk delete is not available yet">
              Delete {selectedDesIds.length} selected
            </Button>
          )
        }
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search designations" />
        <FilterSelect label="Department" icon={Building2} value={activeFilters.departmentId} options={departmentOptions} onChange={setFilter("departmentId")} />
        <FilterSelect label="Designation" icon={Briefcase} value={activeFilters.name} options={nameOptions} onChange={setFilter("name")} />
        <FilterSelect label="Status" icon={CircleDot} value={activeFilters.status} options={STATUS_OPTIONS} onChange={setFilter("status")} />
        {anyFilter && <Button variant="link" size="sm" onClick={() => setActiveFilters(EMPTY_FILTERS)}>Clear filters</Button>}
      </Toolbar>
      <DataTable
        columns={COLUMNS}
        rows={rows}
        pagination
        selectable
        selectedKeys={selectedDesIds}
        onSelectionChange={setSelectedDesIds}
        rowActions={(des) => (
          <OrgRowActions record={des} name={des.name} kind="designation" onStatus={handleStatus} onDelete={handleDelete} />
        )}
        emptyState={{
          icon: Briefcase,
          title: filtering ? "No designations match" : "No designations yet",
          text: filtering ? "Try a different search or clear the filters." : "Add a designation inside a department.",
        }}
        caption="Designations"
      />
      {confirmDialog}
    </Card>
  );
};

export default DesignationList;
