// Departments list (/app/organisation/departments).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, CircleDot, Hash, Plus, Trash2 } from "lucide-react";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { Badge, Button, Card, DataTable, SearchInput, StatusPill, Toolbar, useToast } from "../../../ui";
import { FilterSelect } from "../../Shared/FormLayout";
import useConfirm from "../../Shared/useConfirm";
import OrgRowActions from "../Organisation/OrgRowActions";
import styles from "../Organisation/Organisation.module.css";

const EMPTY_FILTERS = { name: "", code: "", status: "" };
const STATUS_OPTIONS = [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }];
const uniqueOptions = (values) =>
  Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v }));

const COLUMNS = [
  { key: "name", header: "Name", sortable: true, render: (d) => <span className={styles.name}>{d.name}</span> },
  { key: "code", header: "Code", sortable: true, render: (d) => <span className={styles.code}>{d.code || "-"}</span> },
  {
    key: "description",
    header: "Description",
    render: (d) =>
      d.description ? <span className={styles.description} title={d.description}>{d.description}</span> : <span className={styles.muted}>-</span>,
  },
  {
    key: "manager",
    header: "Manager",
    sortable: true,
    minWidth: 160,
    sortValue: (d) => d.managerName || "",
    render: (d) =>
      d.managerName ? (
        <span title={d.managerStatus && d.managerStatus !== "Active" ? `Manager is ${d.managerStatus}: requests go to HR` : undefined}>
          <span className={styles.name}>{d.managerName}</span>
          {d.managerCode && <span className={styles.muted}> · {d.managerCode}</span>}
          {d.managerStatus && d.managerStatus !== "Active" && <StatusPill status={d.managerStatus} size="sm" />}
          {d.managerHasLogin === false && (
            <span title="The manager has no active login, so approvals skip them. Edit the department to create one.">
              {" "}<Badge tone="warning" size="sm">No login</Badge>
            </span>
          )}
        </span>
      ) : (
        <span className={styles.muted} title="Requests go straight to HR">Not set</span>
      ),
  },
  { key: "employeeCount", header: "Employees", align: "right", sortable: true, render: (d) => d.employeeCount ?? 0 },
  { key: "status", header: "Status", sortable: true, render: (d) => (d.status ? <StatusPill status={d.status} size="sm" /> : "-") },
];

const DepartmentList = () => {
  const { departments, updateDepartmentStatus, deleteDepartment } = useDepartments();
  const { employees } = useEmployees();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirm, confirmDialog] = useConfirm();
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [selectedDeptIds, setSelectedDeptIds] = useState([]);

  const filteredDepartments = useMemo(() => {
    const employeeList = Array.isArray(employees) ? employees : [];
    const term = search.trim().toLowerCase();
    return (departments || [])
      .map((dept) => ({
        ...dept,
        employeeCount: employeeList.filter((emp) => emp.departmentCode?.toUpperCase() === dept.code?.toUpperCase()).length,
      }))
      .filter(
        (dept) =>
          (!activeFilters.status || dept.status === activeFilters.status) &&
          (!activeFilters.name || dept.name === activeFilters.name) &&
          (!activeFilters.code || dept.code === activeFilters.code) &&
          (!term || [dept.name, dept.code, dept.description].some((v) => v && v.toLowerCase().includes(term)))
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [departments, employees, activeFilters, search]);

  useEffect(() => {
    setSelectedDeptIds([]);
  }, [activeFilters, filteredDepartments]);

  const handleStatus = useCallback(
    (dept, newStatus) => {
      updateDepartmentStatus(dept.id, newStatus);
      toast.success(`${dept.name} set as ${newStatus.toLowerCase()}.`);
    },
    [updateDepartmentStatus, toast]
  );

  const handleDelete = useCallback(
    async (dept) => {
      const employeesInDept = (employees || []).filter((e) => e.departmentCode?.toUpperCase() === dept.code?.toUpperCase()).length;
      if (employeesInDept > 0) {
        toast.error(`It currently has ${employeesInDept} employee(s) assigned (matched by code).`, `Cannot delete "${dept.name}"`);
        return;
      }
      const ok = await confirm({
        title: "Delete department?",
        message: `${dept.name} (${dept.code || "N/A"}) and its designations will be removed. This cannot be undone.`,
        confirmLabel: "Delete department",
        danger: true,
      });
      if (!ok) return;
      if (typeof deleteDepartment !== "function") {
        toast.error(`Deletion for Department ID ${dept.id} not implemented.`);
        return;
      }
      deleteDepartment(dept.id)
        .then(() => toast.success(`${dept.name} was deleted.`))
        .catch((err) => toast.error(err.message || "The department could not be deleted.", "Delete failed"));
    },
    [confirm, deleteDepartment, employees, toast]
  );

  const setFilter = (key) => (value) => setActiveFilters((prev) => ({ ...prev, [key]: value }));
  const filtering = Object.values(activeFilters).some(Boolean) || Boolean(search.trim());
  const all = departments || [];

  return (
    <Card
      padding="none"
      title="Departments"
      subtitle={`${all.length} department${all.length === 1 ? "" : "s"} · each has its own designations`}
      actions={<Button variant="primary" iconLeft={Plus} to="/app/organisation/departments/add">Add department</Button>}
    >
      <Toolbar
        inset
        actions={
          selectedDeptIds.length > 0 && (
            <Button size="sm" iconLeft={Trash2} disabled title="Bulk delete is not available yet">
              Delete {selectedDeptIds.length} selected
            </Button>
          )
        }
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search departments" />
        <FilterSelect label="Name" icon={Building2} value={activeFilters.name} options={uniqueOptions(all.map((d) => d.name))} onChange={setFilter("name")} />
        <FilterSelect label="Code" icon={Hash} value={activeFilters.code} options={uniqueOptions(all.map((d) => d.code))} onChange={setFilter("code")} />
        <FilterSelect label="Status" icon={CircleDot} value={activeFilters.status} options={STATUS_OPTIONS} onChange={setFilter("status")} />
        {Object.values(activeFilters).some(Boolean) && (
          <Button variant="link" size="sm" onClick={() => setActiveFilters(EMPTY_FILTERS)}>Clear filters</Button>
        )}
      </Toolbar>
      <DataTable
        columns={COLUMNS}
        rows={filteredDepartments}
        pagination
        selectable
        selectedKeys={selectedDeptIds}
        onSelectionChange={setSelectedDeptIds}
        rowActions={(dept) => (
          <OrgRowActions record={dept} name={dept.name} kind="department" onStatus={handleStatus} onDelete={handleDelete}
            onEdit={(d) => navigate(`/app/organisation/departments/${d.id}/edit`)} />
        )}
        emptyState={{
          icon: Building2,
          title: filtering ? "No departments match" : "No departments yet",
          text: filtering ? "Try a different search or clear the filters." : "Add a department to start organising employees.",
        }}
        caption="Departments"
      />
      {confirmDialog}
    </Card>
  );
};

export default DepartmentList;
