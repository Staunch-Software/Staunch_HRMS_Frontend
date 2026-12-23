// Employee self-service portal logins: create, reset, enable / disable.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, LockOpen, MoreHorizontal, Power, PowerOff, Smartphone, UserPlus, Users } from "lucide-react";
import { Alert, Button, Card, Checkbox, DataTable, Dropdown, IconButton, Page, PageHeader, SearchInput, Toolbar, useToast } from "../../../ui";
import { employeeLoginApiService } from "../../../services/employeeLoginApiService";
import { mobileAttendanceApiService } from "../../../services/mobileAttendanceApiService";
import useConfirm from "../../Shared/useConfirm";
import CredentialsModal from "./CredentialsModal";
import { buildLoginColumns, canCreateLogin } from "./employeeLoginColumns";

const EmployeeLoginsPage = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [credentialResult, setCredentialResult] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return employeeLoginApiService
      .list(includeInactive)
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load employee logins."))
      .finally(() => setLoading(false));
  }, [includeInactive]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.employee_code, r.name, r.department, r.designation, r.username].some((v) => v && v.toLowerCase().includes(term))
    );
  }, [rows, search]);

  const selectableRows = visibleRows.filter(canCreateLogin);
  const allVisibleSelected = selectableRows.length > 0 && selectableRows.every((r) => selected.has(r.employee_id));
  const someVisibleSelected = selectableRows.some((r) => selected.has(r.employee_id));

  const toggleRow = (employeeId) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(employeeId)) next.delete(employeeId);
      else next.add(employeeId);
      return next;
    });

  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      selectableRows.forEach((r) => (allVisibleSelected ? next.delete(r.employee_id) : next.add(r.employee_id)));
      return next;
    });

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(err.message || "The request failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSelected = () =>
    run(async () => {
      const result = await employeeLoginApiService.bulkCreate([...selected]);
      setSelected(new Set());
      setCredentialResult(result);
      await load();
    });

  const handleCreateAll = async () => {
    const pending = rows.filter(canCreateLogin).length;
    const ok = await confirm({
      title: "Create logins for all active employees?",
      message: `Logins will be created for every active employee without one (${pending}). Temporary passwords are shown once afterwards.`,
      confirmLabel: `Create ${pending} login${pending === 1 ? "" : "s"}`,
    });
    if (!ok) return;
    run(async () => {
      const result = await employeeLoginApiService.createForAllActive();
      setSelected(new Set());
      setCredentialResult(result);
      await load();
    });
  };

  const handleReset = async (row) => {
    const ok = await confirm({
      title: "Reset password?",
      message: `Reset the password for ${row.name || row.employee_code}? Their current password stops working.`,
      confirmLabel: "Reset password",
      danger: true,
    });
    if (!ok) return;
    run(async () => {
      const credential = await employeeLoginApiService.resetPassword(row.employee_id);
      setCredentialResult({ created: [credential], skipped: [] });
      await load();
    });
  };

  const handleResetPhone = async (row) => {
    const name = row.name || row.employee_code;
    const ok = await confirm({
      title: "Reset attendance phone?",
      message: `${name} can then register a new phone in the Staunch HRMS app. Punches queued on the old phone stop uploading.`,
      confirmLabel: "Reset phone",
      danger: true,
    });
    if (!ok) return;
    run(async () => {
      const device = await mobileAttendanceApiService.resetDevice(row.employee_id);
      toast.success(device ? `Phone reset for ${name}.` : `${name} had no registered phone.`);
    });
  };

  const handleUnlock = (row) =>
    run(async () => {
      const updated = await employeeLoginApiService.unlock(row.employee_id);
      setRows((prev) => prev.map((r) => (r.employee_id === updated.employee_id ? updated : r)));
      toast.success(`Login unlocked for ${row.name || row.employee_code}.`);
    });

  const handleToggleEnabled = async (row) => {
    const name = row.name || row.employee_code;
    if (row.login_enabled) {
      const ok = await confirm({ title: "Disable login?", message: `Disable the login for ${name}?`, confirmLabel: "Disable login", danger: true });
      if (!ok) return;
    }
    run(async () => {
      const updated = row.login_enabled
        ? await employeeLoginApiService.disable(row.employee_id)
        : await employeeLoginApiService.enable(row.employee_id);
      setRows((prev) => prev.map((r) => (r.employee_id === updated.employee_id ? updated : r)));
      toast.success(`Login ${row.login_enabled ? "disabled" : "enabled"} for ${name}.`);
    });
  };

  const columns = buildLoginColumns({
    selected, toggleRow, allVisibleSelected, someVisibleSelected, selectableCount: selectableRows.length, toggleAllVisible,
  });

  return (
    <Page>
      <PageHeader
        subtitle="Employees sign in to the self-service portal with their Employee ID as the username. New logins get a temporary password that must be changed at first sign-in."
        actions={
          <>
            <Button iconLeft={Users} disabled={busy} onClick={handleCreateAll}>Create for all active</Button>
            <Button variant="primary" iconLeft={UserPlus} disabled={busy || selected.size === 0} loading={busy && selected.size > 0}
              onClick={handleCreateSelected}>
              Create logins{selected.size ? ` (${selected.size})` : ""}
            </Button>
          </>
        }
      />
      {error && <Alert tone="danger" title="Employee logins could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <Toolbar inset>
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, ID, department..." />
          <Checkbox label="Show inactive employees" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
        </Toolbar>
        <DataTable stackOnMobile
          columns={columns}
          rows={visibleRows}
          rowKey="employee_id"
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [10, 25, 50, 100] }}
          rowActions={(row) =>
            row.has_login && (
              <Dropdown
                trigger={<IconButton icon={MoreHorizontal} label={`Login actions for ${row.name || row.employee_code}`} size="sm" disabled={busy} />}
                items={[
                  ...(row.locked ? [{ label: "Unlock login", icon: LockOpen, onClick: () => handleUnlock(row) }] : []),
                  { label: "Reset password", icon: KeyRound, onClick: () => handleReset(row) },
                  { label: "Reset attendance phone", icon: Smartphone, onClick: () => handleResetPhone(row) },
                  row.login_enabled
                    ? { label: "Disable login", icon: PowerOff, danger: true, onClick: () => handleToggleEnabled(row) }
                    : { label: "Enable login", icon: Power, onClick: () => handleToggleEnabled(row) },
                ]}
              />
            )
          }
          emptyState={{ icon: Users, title: "No employees found", text: search ? "Try a different search." : undefined }}
          caption="Employee logins"
        />
      </Card>
      {credentialResult && <CredentialsModal result={credentialResult} onClose={() => setCredentialResult(null)} />}
      {confirmDialog}
    </Page>
  );
};

export default EmployeeLoginsPage;
