import React, { useCallback, useEffect, useMemo, useState } from "react";
import { HandCoins, Plus, Users, Wallet } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  DataTable,
  Grid,
  Page,
  PageHeader,
  SearchInput,
  SegmentedControl,
  StatCard,
  StatusPill,
  Toolbar,
  formatCurrency,
  formatDate,
} from "../../../../ui";
import { salaryAdvanceApiService } from "../../../../services/salaryAdvanceApiService";
import NewAdvanceDrawer from "./NewAdvanceDrawer";
import AdvanceDetailDrawer from "./AdvanceDetailDrawer";
import { ADVANCE_HELP, formatMonth } from "./advanceUtils";
import styles from "./Advances.module.css";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "CLOSED", label: "Closed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "", label: "All" },
];

const sum = (rows, key) => rows.reduce((total, r) => total + (Number(r[key]) || 0), 0);

const AdvanceSalaryPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setRows((await salaryAdvanceApiService.list()) || []);
    } catch (err) {
      setError(err.message || "Could not load salary advances.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = useMemo(() => rows.filter((r) => r.status === "ACTIVE"), [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!q || `${r.employee_name || ""} ${r.employee_code || ""}`.toLowerCase().includes(q))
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
          <span className={styles.meta}>{r.employee_code}</span>
        </span>
      ),
    },
    { key: "given_on", header: "Given on", sortable: true, render: (r) => formatDate(r.given_on) },
    { key: "amount", header: "Amount", align: "right", sortable: true, render: (r) => formatCurrency(r.amount) },
    {
      key: "installment_amount",
      header: "Installment",
      align: "right",
      render: (r) => (r.installments ? `${r.installments} months` : formatCurrency(r.installment_amount)),
    },
    { key: "recovered", header: "Recovered", align: "right", sortable: true, render: (r) => formatCurrency(r.recovered) },
    {
      key: "outstanding",
      header: "Outstanding",
      align: "right",
      sortable: true,
      render: (r) => <strong>{formatCurrency(r.outstanding)}</strong>,
    },
    { key: "next_recovery_month", header: "Next recovery", render: (r) => formatMonth(r.next_recovery_month) },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
  ];

  return (
    <Page>
      <PageHeader
        subtitle={ADVANCE_HELP}
        actions={
          <Button variant="primary" iconLeft={Plus} onClick={() => setCreating(true)}>
            New advance
          </Button>
        }
      />

      {error && (
        <Alert tone="danger" title="Could not load salary advances" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}

      <Grid min={220}>
        <StatCard icon={Users} label="Active advances" value={String(active.length)} tone="primary" loading={loading} />
        <StatCard
          icon={Wallet}
          label="Total outstanding"
          value={formatCurrency(sum(active, "outstanding"))}
          tone="warning"
          loading={loading}
        />
        <StatCard
          icon={HandCoins}
          label="Recovered so far"
          value={formatCurrency(sum(active, "recovered"))}
          footnote="On active advances"
          tone="success"
          loading={loading}
        />
      </Grid>

      <Card padding="none">
        <Toolbar inset>
          <SegmentedControl size="sm" ariaLabel="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <SearchInput value={query} onChange={setQuery} placeholder="Search employee" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={visible}
          loading={loading}
          pagination
          defaultSort={{ key: "given_on", direction: "desc" }}
          onRowClick={(r) => setOpenId(r.id)}
          caption="Salary advances"
          emptyState={{
            icon: HandCoins,
            title: status === "ACTIVE" && !query ? "No active advances" : "No advances match",
            text: status === "ACTIVE" && !query ? "Record an advance to start recovering it through payroll." : "Try another status or search.",
            action:
              status === "ACTIVE" && !query ? (
                <Button variant="primary" iconLeft={Plus} onClick={() => setCreating(true)}>
                  New advance
                </Button>
              ) : undefined,
          }}
        />
      </Card>

      <NewAdvanceDrawer
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(created) => {
          setCreating(false);
          load();
          if (created?.id) setOpenId(created.id);
        }}
      />
      <AdvanceDetailDrawer advanceId={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </Page>
  );
};

export default AdvanceSalaryPage;
