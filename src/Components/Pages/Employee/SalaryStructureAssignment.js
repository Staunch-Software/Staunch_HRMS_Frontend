// Assigns salary components (from the salary-components catalog) to an
// employee, with an optional per-employee value override, and ends existing
// assignments. Opened from the Employee List row actions and after adding an employee.
import React, { useCallback, useEffect, useState } from "react";
import { Layers } from "lucide-react";
import { Alert, Button, Checkbox, DataTable, Modal } from "../../../ui";
import { payrollApiService } from "../../../services/payrollApiService";
import { employeeApiService } from "../../../services/employeeApiService";
import { buildStructureColumns } from "./salaryStructureColumns";
import styles from "./SalaryStructureAssignment.module.css";

const todayIso = () => new Date().toISOString().slice(0, 10);

const SalaryStructureAssignment = ({ employee, isOpen, onClose, introText }) => {
  const [components, setComponents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [overrides, setOverrides] = useState({});
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savingCode, setSavingCode] = useState(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const employeeId = employee?.id;

  const reload = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError("");
    try {
      const [allComponents, structure] = await Promise.all([
        payrollApiService.getSalaryComponents(),
        employeeApiService.getSalaryStructure(employeeId),
      ]);
      setComponents(allComponents.filter((c) => c.status !== false));
      setAssignments(structure);
    } catch (err) {
      setError(err.message || "Failed to load salary structure.");
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    if (isOpen) reload();
  }, [isOpen, reload]);

  if (!isOpen || !employee) return null;

  const byComponentId = Object.fromEntries(assignments.map((row) => [row.salaryComponentId, row]));
  const assignmentFor = (c) => byComponentId[c.id];
  const unassigned = components.filter((c) => !assignmentFor(c));
  const selectedIds = Object.keys(selected).filter((id) => selected[id]);
  const allSelected = unassigned.length > 0 && unassigned.every((c) => selected[c.id]);

  const toggleAll = () => setSelected(allSelected ? {} : Object.fromEntries(unassigned.map((c) => [c.id, true])));

  const handleAssignSelected = async () => {
    if (selectedIds.length === 0) return;
    setBulkSaving(true);
    setError("");
    const failures = [];
    for (const idStr of selectedIds) {
      const id = Number(idStr);
      const component = components.find((c) => c.id === id);
      const overrideValue = overrides[id];
      try {
        await employeeApiService.assignSalaryComponent(employeeId, {
          salaryComponentId: id,
          valueOverride: overrideValue !== undefined && overrideValue !== "" ? overrideValue : null,
          effectiveFrom: todayIso(),
        });
      } catch (err) {
        failures.push(`${component?.name || id}: ${err.message}`);
      }
    }
    setSelected({});
    await reload();
    setBulkSaving(false);
    if (failures.length > 0) setError(`Some components could not be assigned: ${failures.join("; ")}`);
  };

  const handleEnd = async (assignment, component) => {
    setSavingCode(component.code);
    setError("");
    try {
      await employeeApiService.endSalaryStructureAssignment(assignment.id);
      await reload();
    } catch (err) {
      setError(err.message || `Failed to end assignment for ${component.name}.`);
    } finally {
      setSavingCode(null);
    }
  };

  const columns = buildStructureColumns({
    assignmentFor, selected, overrides, savingCode, onEnd: handleEnd,
    toggle: (id) => setSelected((prev) => ({ ...prev, [id]: !prev[id] })),
    setOverride: (id, value) => setOverrides((prev) => ({ ...prev, [id]: value })),
  });
  columns[0].header = (
    <Checkbox checked={allSelected} onChange={toggleAll} disabled={unassigned.length === 0} aria-label="Select all unassigned components" />
  );

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="Salary structure"
      subtitle={`${employee.firstName} ${employee.lastName || ""} (${employee.employeeId || employeeId})`}
      footer={
        <>
          <Button onClick={onClose}>{introText ? "Done" : "Close"}</Button>
          <Button variant="primary" loading={bulkSaving} disabled={selectedIds.length === 0} onClick={handleAssignSelected}>
            Assign selected ({selectedIds.length})
          </Button>
        </>
      }
    >
      <div className={styles.stack}>
        {introText && <Alert tone="success">{introText}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
        <div className={styles.tableBox}>
          <DataTable
            dense
            columns={columns}
            rows={components}
            loading={loading}
            caption="Salary components"
            emptyState={{ icon: Layers, title: "No active salary components", text: "Add components under Settings > Payroll > Earnings & Deductions." }}
          />
        </div>
      </div>
    </Modal>
  );
};

export default SalaryStructureAssignment;
