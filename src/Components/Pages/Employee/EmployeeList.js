// Employee list: search, filters, column picker, Excel import and row actions.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Columns3, FileSpreadsheet, Plus, Users } from "lucide-react";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { Button, Card, DataTable, IconButton, Page, PageHeader, SearchInput, Toolbar, formatNumber, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import ColumnsPopup from "./ColumnsPopup";
import EmployeeFilters, { EMPTY_FILTERS, applyFilters, hasFilters } from "./EmployeeFilters";
import EmployeeRowActions from "./EmployeeRowActions";
import SalaryStructureAssignment from "./SalaryStructureAssignment";
import EmployeeImportModal from "./EmployeeImportModal";
import { buildColumns, employeeKey, formatName } from "./employeeListColumns";
import styles from "./EmployeeList.module.css";

const matchesSearch = (emp, term) =>
  !term ||
  [formatName(emp), emp.employeeId, emp.workEmail, emp.mobileNumber, emp.department, emp.designation]
    .some((value) => value && String(value).toLowerCase().includes(term));

const EmployeeList = () => {
  const { employees, updateEmployeeStatus, deleteEmployee, refreshEmployees } = useEmployees();
  const { refreshDepartments } = useDepartments();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isColumnsPopupOpen, setIsColumnsPopupOpen] = useState(false);
  const [salaryStructureEmployee, setSalaryStructureEmployee] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedColumns, setSelectedColumns] = useState(["workEmail", "department", "status", "action"]);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);

  const list = useMemo(() => (Array.isArray(employees) ? employees : []), [employees]);
  const filteredEmployees = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applyFilters(list, activeFilters).filter(
      (emp) => employeeKey(emp) != null && matchesSearch(emp, term)
    );
  }, [list, activeFilters, search]);

  useEffect(() => {
    setSelectedKeys([]);
  }, [activeFilters, filteredEmployees]);

  const columns = useMemo(() => buildColumns(selectedColumns), [selectedColumns]);
  const showActions = selectedColumns.includes("action");

  const handleSaveStatus = (employee, newStatus) => {
    if (typeof updateEmployeeStatus === "function") updateEmployeeStatus(employeeKey(employee), newStatus);
    else console.error("updateEmployeeStatus context function missing");
  };

  const handleDeleteEmployee = useCallback(
    async (employee) => {
      const name = formatName(employee) || employee.employeeId;
      const ok = await confirm({
        title: "Delete employee?",
        message: `${name} (ID: ${employee.employeeId || employeeKey(employee)}) will be deleted permanently. This cannot be undone.`,
        confirmLabel: "Delete employee",
        danger: true,
      });
      if (!ok) return;
      if (typeof deleteEmployee !== "function") {
        toast.error(`Deletion for Employee ID ${employeeKey(employee)} not implemented.`);
        return;
      }
      deleteEmployee(employeeKey(employee))
        .then(() => toast.success(`${name} was deleted.`))
        .catch((err) => toast.error(err.message || "The employee could not be deleted.", "Delete failed"));
    },
    [confirm, deleteEmployee, toast]
  );

  const filtering = hasFilters(activeFilters) || Boolean(search.trim());
  const emptyState = filtering
    ? { icon: Users, title: "No employees match", text: "Try a different search or clear the filters." }
    : {
        icon: Users,
        title: list.length > 0 ? "No employees found" : "No employees yet",
        text: "Add your first employee or import the employee master from Excel.",
        action: <Button variant="primary" size="sm" iconLeft={Plus} to="/app/employee/add">Add employee</Button>,
      };

  return (
    <Page>
      <PageHeader
        subtitle={`${formatNumber(list.length)} employee${list.length === 1 ? "" : "s"} in total`}
        actions={
          <>
            <Button iconLeft={FileSpreadsheet} onClick={() => setIsImportOpen(true)}>Import from Excel</Button>
            <Button variant="primary" iconLeft={Plus} to="/app/employee/add">Add employee</Button>
          </>
        }
      />
      <Card padding="none">
        <Toolbar
          className={styles.filters}
          inset
          actions={
            <>
              {selectedKeys.length > 0 && <span className={styles.selectedNote}>{selectedKeys.length} selected</span>}
              <IconButton icon={Columns3} label="Choose columns" variant="secondary" onClick={() => setIsColumnsPopupOpen(true)} />
            </>
          }
        >
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, ID, email..." />
          <EmployeeFilters employees={list} filters={activeFilters} onChange={setActiveFilters} />
        </Toolbar>
        <DataTable
          stackOnMobile
          columns={columns}
          rows={filteredEmployees}
          rowKey={employeeKey}
          pagination={{ pageSize: 25, pageSizeOptions: [10, 25, 50, 100] }}
          defaultSort={{ key: "employee", direction: "asc" }}
          selectable
          selectedKeys={selectedKeys}
          onSelectionChange={setSelectedKeys}
          onRowClick={(emp) => navigate(`/app/employee/edit/${emp.id}`)}
          rowActions={
            showActions
              ? (emp) => (
                  <EmployeeRowActions
                    employee={emp}
                    onSalaryStructure={setSalaryStructureEmployee}
                    onStatus={handleSaveStatus}
                    onDelete={handleDeleteEmployee}
                  />
                )
              : undefined
          }
          emptyState={emptyState}
          caption="Employees"
        />
      </Card>

      <ColumnsPopup
        isOpen={isColumnsPopupOpen}
        onClose={() => setIsColumnsPopupOpen(false)}
        onSave={(keys) => {
          setSelectedColumns(keys);
          setIsColumnsPopupOpen(false);
        }}
        currentSelectedColumns={selectedColumns}
      />
      {isImportOpen && (
        <EmployeeImportModal
          onClose={() => setIsImportOpen(false)}
          onImported={() => Promise.all([refreshEmployees(), refreshDepartments()]).catch(() => {})}
        />
      )}
      <SalaryStructureAssignment
        employee={salaryStructureEmployee}
        isOpen={!!salaryStructureEmployee}
        onClose={() => setSalaryStructureEmployee(null)}
      />
      {confirmDialog}
    </Page>
  );
};

export default EmployeeList;
