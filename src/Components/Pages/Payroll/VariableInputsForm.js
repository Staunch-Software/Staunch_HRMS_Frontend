// Manual per-employee variable-input entry (present days / LOP / overtime /
// one ad-hoc earning + one ad-hoc deduction) for a run's period, before
// calculating. Excel bulk upload is the primary path; this stays simple.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Save, Users } from "lucide-react";
import { Alert, Button, Card, DataTable, SearchInput, Toolbar, useToast } from "../../../ui";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import { buildVariableInputColumns, employeeName } from "./variableInputColumns";
import styles from "./VariableInputsForm.module.css";

const blankRow = () => ({
  presentDays: "",
  lopDays: "0",
  overtimeHours: "0",
  adHocEarningCode: "",
  adHocEarningAmount: "",
  adHocDeductionCode: "",
  adHocDeductionAmount: "",
  saved: false,
});

const VariableInputsForm = ({ employees, periodStart, periodEnd, disabled }) => {
  const toast = useToast();
  const [rows, setRows] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    if (!periodStart || !periodEnd) return;
    try {
      const existing = await payrollRunApiService.listVariableInputs(periodStart, periodEnd);
      const byEmployee = {};
      existing.forEach((vi) => {
        byEmployee[vi.employeeId] = {
          presentDays: vi.presentDays ?? "",
          lopDays: String(vi.lopDays ?? 0),
          overtimeHours: String(vi.overtimeHours ?? 0),
          adHocEarningCode: vi.adHocEarnings?.[0]?.componentCode || "",
          adHocEarningAmount: vi.adHocEarnings?.[0]?.amount ?? "",
          adHocDeductionCode: vi.adHocDeductions?.[0]?.componentCode || "",
          adHocDeductionAmount: vi.adHocDeductions?.[0]?.amount ?? "",
          saved: true,
          status: vi.status,
        };
      });
      setRows(byEmployee);
    } catch (err) {
      setError(err.message || "Failed to load existing variable inputs.");
    }
  }, [periodStart, periodEnd]);

  useEffect(() => {
    load();
  }, [load]);

  const getRow = (employeeId) => rows[employeeId] || blankRow();

  const updateRow = (employeeId, field, value) => {
    setRows((prev) => ({
      ...prev,
      [employeeId]: { ...(prev[employeeId] || blankRow()), [field]: value, saved: false },
    }));
  };

  const handleSave = async (employeeId) => {
    const row = getRow(employeeId);
    setSavingId(employeeId);
    try {
      const adHocEarnings = row.adHocEarningCode
        ? [{ componentCode: row.adHocEarningCode, amount: row.adHocEarningAmount || 0 }]
        : [];
      const adHocDeductions = row.adHocDeductionCode
        ? [{ componentCode: row.adHocDeductionCode, amount: row.adHocDeductionAmount || 0 }]
        : [];
      await payrollRunApiService.upsertVariableInput({
        employeeId,
        periodStart,
        periodEnd,
        presentDays: row.presentDays,
        lopDays: row.lopDays,
        overtimeHours: row.overtimeHours,
        adHocEarnings,
        adHocDeductions,
      });
      setRows((prev) => ({ ...prev, [employeeId]: { ...row, saved: true } }));
    } catch (err) {
      toast.error(err.message || "Failed to save variable input.", "Could not save");
    } finally {
      setSavingId(null);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = employees || [];
    if (!q) return list;
    return list.filter((emp) => `${employeeName(emp)} ${emp.employeeId}`.toLowerCase().includes(q));
  }, [employees, query]);

  const columns = buildVariableInputColumns({ getRow, updateRow, disabled });
  const savedCount = (employees || []).filter((emp) => rows[emp.id]?.saved).length;

  return (
    <Card
      padding="none"
      title="Variable inputs"
      subtitle={`Enter this period's attendance and one-off amounts before calculating · ${savedCount} of ${(employees || []).length} saved`}
    >
      {error && (
        <div className={styles.alertWrap}>
          <Alert tone="danger" onClose={() => setError("")}>{error}</Alert>
        </div>
      )}
      <Toolbar inset>
        <SearchInput value={query} onChange={setQuery} placeholder="Search employees" size="sm" />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={visible}
        pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
        caption="Variable inputs per employee"
        rowActions={(emp) => {
          const row = getRow(emp.id);
          return (
            <Button
              size="sm"
              variant={row.saved ? "ghost" : "primary"}
              iconLeft={row.saved ? Check : Save}
              loading={savingId === emp.id}
              disabled={disabled}
              onClick={() => handleSave(emp.id)}
            >
              {row.saved ? "Saved" : "Save"}
            </Button>
          );
        }}
        emptyState={{ icon: Users, title: "No active employees", text: query ? "Try a different search." : undefined }}
      />
    </Card>
  );
};

export default VariableInputsForm;
