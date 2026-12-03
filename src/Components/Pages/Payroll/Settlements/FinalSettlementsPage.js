import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Banknote, Plus, Settings } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  DataTable,
  Page,
  PageHeader,
  SearchInput,
  StatusPill,
  Tabs,
  Toolbar,
  formatCurrency,
  formatDate,
} from "../../../../ui";
import { finalSettlementApiService } from "../../../../services/finalSettlementApiService";
import SettlementSettingsDrawer from "./SettlementSettingsDrawer";
import { STATUS_TABS } from "./settlementUtils";
import styles from "./Settlements.module.css";

const NEW_PATH = "/app/payroll/final-settlements/new";

const FinalSettlementsPage = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setRows((await finalSettlementApiService.list()) || []);
    } catch (err) {
      setError(err.message || "Could not load settlements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const tabs = useMemo(
    () =>
      STATUS_TABS.map((t) => ({
        ...t,
        count: loading ? undefined : t.value ? rows.filter((r) => r.status === t.value).length : rows.length,
      })),
    [rows, loading]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!q || `${r.employee_name || ""} ${r.employee_code || ""} ${r.department || ""}`.toLowerCase().includes(q))
    );
  }, [rows, status, query]);

  const columns = [
    {
      key: "employee_name",
      header: "Employee",
      sortable: true,
      render: (r) => (
        <span className={styles.employee}>
          <strong>{r.employee_name}</strong>
          <span className={styles.meta}>
            {[r.employee_code, r.department].filter(Boolean).join(" · ")}
          </span>
        </span>
      ),
    },
    { key: "last_working_day", header: "Last working day", sortable: true, render: (r) => formatDate(r.last_working_day) },
    {
      key: "net_payable",
      header: "Net payable",
      align: "right",
      sortable: true,
      render: (r) =>
        Number(r.net_payable) < 0 ? (
          <span className={styles.lineLabel}>
            <strong className={styles.negative}>{formatCurrency(Math.abs(Number(r.net_payable)))}</strong>
            <span className={styles.meta}>Recoverable</span>
          </span>
        ) : (
          <strong>{formatCurrency(r.net_payable)}</strong>
        ),
    },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
    { key: "approved_by", header: "Approved by", render: (r) => r.approved_by || "-" },
    { key: "paid_on", header: "Paid on", sortable: true, render: (r) => formatDate(r.paid_on) },
  ];

  return (
    <Page>
      <PageHeader
        subtitle="Full and final settlement for employees who leave: last salary, leave encashment, gratuity, notice pay and recoveries."
        actions={
          <>
            <Button iconLeft={Settings} onClick={() => setSettingsOpen(true)}>
              Settings
            </Button>
            <Button variant="primary" iconLeft={Plus} to={NEW_PATH}>
              New settlement
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="danger" title="Could not load settlements" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}

      <Tabs ariaLabel="Settlement status" items={tabs} value={status} onChange={setStatus} />
      <Card padding="none">
        <Toolbar inset>
          <SearchInput value={query} onChange={setQuery} placeholder="Search employee or department" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={visible}
          loading={loading}
          pagination
          defaultSort={{ key: "last_working_day", direction: "desc" }}
          onRowClick={(r) => navigate(`/app/payroll/final-settlements/${r.id}`)}
          caption="Final settlements"
          emptyState={{
            icon: Banknote,
            title: rows.length ? "No settlements match" : "No settlements yet",
            text: rows.length ? "Try another status or search." : "Start a settlement when an employee resigns or leaves.",
            action: rows.length ? undefined : (
              <Button variant="primary" iconLeft={Plus} to={NEW_PATH}>
                New settlement
              </Button>
            ),
          }}
        />
      </Card>

      <SettlementSettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Page>
  );
};

export default FinalSettlementsPage;
