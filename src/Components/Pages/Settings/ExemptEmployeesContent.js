// Settings > Users & Access > Exempt employees: senior officials left out of
// attendance, payroll or approvals.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, ShieldOff, UserMinus } from "lucide-react";
import { Alert, Button, Card, DataTable, FormField, Modal, Page, PageHeader, Select, Toggle, useToast } from "../../../ui";
import { employeeExemptionApiService } from "../../../services/employeeExemptionApiService";
import useEmployeeOptions from "../Payroll/useEmployeeOptions";
import styles from "./ExemptEmployees.module.css";

const SWITCHES = [
  {
    field: "attendance_exempt",
    label: "Attendance",
    help: "Left out of Monthly Summary processing, so no LOP, late marks or short-hours deductions. Not counted in the dashboard attendance figures.",
  },
  {
    field: "payroll_exempt",
    label: "Payroll",
    help: "Left out of payroll runs, payslips, bank files and the PF, ESI and TDS files. No salary advances or final settlement here.",
  },
  {
    field: "approval_exempt",
    label: "Approvals",
    help: "Their own leave, permission, WFH and missed-punch requests are approved as soon as they submit them. HR gets a note.",
  },
];

const NONE = { attendance_exempt: false, payroll_exempt: false, approval_exempt: false };

const ExemptEmployeesContent = () => {
  const toast = useToast();
  const { options: employeeOptions, loading: employeesLoading } = useEmployeeOptions();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);
  const [adding, setAdding] = useState({ employeeId: null, ...NONE });
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return employeeExemptionApiService
      .list()
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load the exempt employees."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const listed = useMemo(() => new Set(rows.map((r) => r.id)), [rows]);
  const addOptions = useMemo(
    () => employeeOptions.filter((o) => !listed.has(o.value) && o.status === "Active"),
    [employeeOptions, listed]
  );

  const save = async (employeeId, changes, message) => {
    setBusy(employeeId);
    try {
      const saved = await employeeExemptionApiService.update(employeeId, changes);
      const stillExempt = SWITCHES.some((s) => saved[s.field]);
      setRows((prev) => {
        const others = prev.filter((r) => r.id !== saved.id);
        const next = stillExempt ? [...others, saved] : others;
        return next.sort((a, b) => a.employee_code.localeCompare(b.employee_code));
      });
      if (message) toast.success(message);
      return true;
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not save");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const add = async () => {
    const { employeeId, ...changes } = adding;
    const option = employeeOptions.find((o) => o.value === employeeId);
    if (await save(employeeId, changes, `${option ? option.label : "Employee"} is now exempt.`)) {
      setAdding({ employeeId: null, ...NONE });
    }
  };

  const confirmRemove = async () => {
    const row = removing;
    if (await save(row.id, NONE, `${row.name} is no longer exempt.`)) setRemoving(null);
  };

  const canAdd = adding.employeeId && SWITCHES.some((s) => adding[s.field]);

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (row) => (
        <span className={styles.stacked}>
          <span>{row.name}</span>
          <span className={styles.secondary}>
            {row.employee_code}
            {row.designation ? ` · ${row.designation}` : ""}
            {row.status !== "Active" ? ` · ${row.status}` : ""}
          </span>
        </span>
      ),
    },
    { key: "department", header: "Department", render: (row) => row.department || <span className={styles.secondary}>-</span> },
    ...SWITCHES.map((s) => ({
      key: s.field,
      header: s.label,
      width: 120,
      render: (row) => (
        <Toggle
          size="sm"
          checked={row[s.field]}
          disabled={busy === row.id}
          aria-label={`${s.label} exempt for ${row.name}`}
          onChange={(checked) => save(row.id, { [s.field]: checked })}
        />
      ),
    })),
    {
      key: "actions",
      header: "",
      width: 110,
      render: (row) => (
        <Button size="sm" variant="ghost" iconLeft={UserMinus} disabled={busy === row.id} onClick={() => setRemoving(row)}>
          Remove
        </Button>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader subtitle="Senior officials who are not part of attendance, payroll or the approval process. Each switch works on its own." />
      {error && <Alert tone="danger" title="Exempt employees could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}

      <Card title="What each switch does">
        <dl className={styles.rules}>
          {SWITCHES.map((s) => (
            <div key={s.field} className={styles.rule}>
              <dt>{s.label}</dt>
              <dd>{s.help}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.secondary}>
          Results already sent to payroll or approved payroll runs are not changed. Reprocess the month or recalculate a draft run to apply a change.
        </p>
      </Card>

      <Card title="Add an employee">
        <div className={styles.addRow}>
          <FormField label="Employee" className={styles.employeeField}>
            <Select options={addOptions} value={adding.employeeId} isLoading={employeesLoading} isClearable
              placeholder="Search by name or ID" onChange={(v) => setAdding((a) => ({ ...a, employeeId: v }))} />
          </FormField>
          <div className={styles.switches}>
            {SWITCHES.map((s) => (
              <Toggle key={s.field} label={s.label} checked={adding[s.field]}
                onChange={(checked) => setAdding((a) => ({ ...a, [s.field]: checked }))} />
            ))}
          </div>
          <Button variant="primary" iconLeft={Plus} disabled={!canAdd} loading={busy === adding.employeeId && !!adding.employeeId}
            onClick={add}>
            Add
          </Button>
        </div>
      </Card>

      <Card title="Exempt employees" subtitle={loading ? null : `${rows.length} employee${rows.length === 1 ? "" : "s"}`} padding="none">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyState={{ icon: ShieldOff, title: "No exempt employees", text: "Everyone follows attendance, payroll and approvals." }}
          caption="Exempt employees"
        />
      </Card>

      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove all exemptions?"
        footer={(
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>Keep</Button>
            <Button variant="primary" loading={busy === removing?.id} onClick={confirmRemove}>Remove</Button>
          </>
        )}
      >
        {removing && (
          <p>
            {removing.name} ({removing.employee_code}) will follow attendance, payroll and approvals like everyone else.
          </p>
        )}
      </Modal>
    </Page>
  );
};

export default ExemptEmployeesContent;
