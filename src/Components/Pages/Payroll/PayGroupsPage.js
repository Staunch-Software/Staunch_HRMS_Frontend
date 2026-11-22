// Settings > Payroll > Pay Groups: list of pay groups; each opens in the formula builder.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";
import { Alert, Button, Card, IconButton, Page, PageHeader, SearchInput, SegmentedControl, Toolbar, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { payGroupApiService } from "../../../services/payGroupApiService";
import PayGroupsTable from "./PayGroups/PayGroupsTable";
import PayGroupCreateModal from "./PayGroups/PayGroupCreateModal";

export const PAY_GROUPS_PATH = "/app/settings/payroll/pay-groups";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const PayGroupsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  // { mode: "new" | "duplicate", source?: group }
  const [createState, setCreateState] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setGroups(await payGroupApiService.listPayGroups());
    } catch (err) {
      setError(err.message || "Could not load pay groups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.filter(
      (g) =>
        (status === "all" || (status === "active") === g.isActive) &&
        (!q || `${g.code} ${g.name} ${g.description || ""}`.toLowerCase().includes(q))
    );
  }, [groups, query, status]);

  const replace = (updated) => setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));

  const setActive = async (group, isActive) => {
    try {
      replace(await payGroupApiService.setPayGroupStatus(group.id, isActive));
      toast.success(`${group.name} is now ${isActive ? "active" : "inactive"}.`);
    } catch (err) {
      if (err.status !== 409) {
        toast.error(err.message, "Could not change the status");
        return;
      }
      const ok = await confirm({
        title: `Deactivate ${group.name}?`,
        message: `${err.message}. Payroll runs skip employees whose pay group is inactive.`,
        confirmLabel: "Deactivate anyway",
        danger: true,
      });
      if (!ok) return;
      try {
        replace(await payGroupApiService.setPayGroupStatus(group.id, false, true));
        toast.success(`${group.name} is now inactive.`);
      } catch (forceErr) {
        toast.error(forceErr.message, "Could not deactivate");
      }
    }
  };

  const onCreated = (group) => {
    setCreateState(null);
    toast.success(`${group.name} created. Add its lines and save.`);
    navigate(`${PAY_GROUPS_PATH}/${group.id}`);
  };

  return (
    <Page>
      <PageHeader
        title="Pay groups"
        subtitle="Each pay group calculates pay with its own lines and formulas. Employees are assigned to a pay group on their salary details."
        actions={
          <>
            <IconButton icon={RefreshCw} label="Refresh" variant="secondary" onClick={load} disabled={loading} />
            <Button variant="primary" iconLeft={Plus} onClick={() => setCreateState({ mode: "new" })}>
              New pay group
            </Button>
          </>
        }
      />
      {error && (
        <Alert tone="danger" title="Pay groups could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      <Card padding="none">
        <Toolbar inset>
          <SearchInput value={query} onChange={setQuery} placeholder="Search pay groups" />
          <SegmentedControl size="sm" value={status} onChange={setStatus} options={STATUS_OPTIONS} ariaLabel="Status" />
        </Toolbar>
        <PayGroupsTable
          groups={visible}
          loading={loading}
          onOpen={(g) => navigate(`${PAY_GROUPS_PATH}/${g.id}`)}
          onDuplicate={(g) => setCreateState({ mode: "duplicate", source: g })}
          onSetActive={setActive}
          onNew={() => setCreateState({ mode: "new" })}
        />
      </Card>
      <PayGroupCreateModal
        open={Boolean(createState)}
        mode={createState?.mode}
        source={createState?.source}
        groups={groups}
        onClose={() => setCreateState(null)}
        onCreated={onCreated}
      />
      {confirmDialog}
    </Page>
  );
};

export default PayGroupsPage;
