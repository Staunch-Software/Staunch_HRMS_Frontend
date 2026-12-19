import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, Page, PageHeader, StatCard, StatusPill } from "../../ui";
import { consoleApi } from "../consoleApi";
import { bytes, when } from "../format";
import styles from "../Console.module.css";

const HealthPage = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await consoleApi.health());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Health · Staunch HRMS Console";
    load();
  }, [load]);

  const withProblems = (rows || []).filter((r) => r.problems.length > 0);
  const columns = [
    {
      key: "name", header: "Customer", minWidth: 200,
      render: (r) => (
        <span className={styles.cellMain}><strong>{r.name}</strong><span className={styles.cellSub}>{r.slug}</span></span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
    {
      key: "problems", header: "Needs attention", minWidth: 220,
      render: (r) => r.problems.length
        ? <span className={styles.badges}>{r.problems.map((p) => <Badge key={p} tone="warning" size="sm">{p}</Badge>)}</span>
        : <Badge tone="success" size="sm">OK</Badge>,
    },
    { key: "last_sync_at", header: "Last attendance sync", minWidth: 150, render: (r) => when(r.last_sync_at) },
    { key: "last_backup_at", header: "Last backup", minWidth: 150, render: (r) => when(r.last_backup_at) },
    { key: "failed_emails", header: "Failed emails", align: "right" },
    { key: "failed_jobs_24h", header: "Failed jobs (24 h)", align: "right" },
    { key: "database_bytes", header: "Database", align: "right", render: (r) => bytes(r.database_bytes) },
  ];

  return (
    <Page>
      <PageHeader title="Health" subtitle="Every customer at a glance. Counts and dates only; no HR data is read."
        actions={<Button iconLeft={RefreshCw} loading={loading} onClick={load}>Refresh</Button>} />
      {error && <Alert tone="danger" title="Could not check health">{error}</Alert>}
      <div className={styles.grid2}>
        <StatCard label="Customers" value={rows ? rows.length : "-"} loading={!rows && !error} />
        <StatCard label="Needing attention" value={rows ? withProblems.length : "-"} loading={!rows && !error} />
      </div>
      <Card padding="none">
        <DataTable columns={columns} rows={rows || []} rowKey="slug" loading={!rows && !error}
          onRowClick={(r) => navigate(`/console/customers/${r.slug}`)} />
      </Card>
    </Page>
  );
};

export default HealthPage;
