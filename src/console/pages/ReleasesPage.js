// Releases: bring every customer database up to the version of the code.
// One customer goes first (canary); if it fails nothing else is touched.
import React, { useCallback, useEffect, useState } from "react";
import { Rocket, RefreshCw } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, Modal, Page, PageHeader, Select, StatusPill, Toggle, useToast,
} from "../../ui";
import { consoleApi, getConsoleUser, ROLE_OWNER } from "../consoleApi";
import { shortRevision, when } from "../format";
import styles from "../Console.module.css";

const resultBadge = (r) => r.ok === true ? <Badge tone="success" size="sm">Migrated</Badge>
  : r.ok === false ? <Badge tone="danger" size="sm">Failed</Badge> : <Badge size="sm">Not started</Badge>;

const ReleasesPage = () => {
  const toast = useToast();
  const owner = getConsoleUser()?.role === ROLE_OWNER;
  const [status, setStatus] = useState(null);
  const [runs, setRuns] = useState(null);
  const [selected, setSelected] = useState(null);
  const [starting, setStarting] = useState(false);
  const [canary, setCanary] = useState(null);
  const [backup, setBackup] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([consoleApi.releaseStatus(), consoleApi.releases()]);
      setStatus(s);
      setRuns(r);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    document.title = "Releases · Staunch HRMS Console";
    load();
  }, [load]);

  useEffect(() => {
    if (!status?.running) return undefined;
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [status?.running, load]);

  const start = async () => {
    setBusy(true);
    try {
      const run = await consoleApi.startRelease({ canary: canary || null, backup });
      toast.success("Release started.");
      setStarting(false);
      setSelected(run);
      load();
    } catch (err) {
      toast.error(err.message, "Not started");
    } finally {
      setBusy(false);
    }
  };

  const behind = (status?.customers || []).filter((c) => c.behind);
  const selectedRun = selected ? (runs || []).find((r) => r.id === selected.id) || selected : null;

  return (
    <Page>
      <PageHeader title="Releases" subtitle="Migrate every customer database to the version of the running code."
        actions={
          <>
            <Button iconLeft={RefreshCw} onClick={load}>Refresh</Button>
            {owner && <Button variant="primary" iconLeft={Rocket} disabled={status?.running} onClick={() => setStarting(true)}>Start release</Button>}
          </>
        } />
      {error && <Alert tone="danger" title="Could not load releases">{error}</Alert>}
      {status && (
        <Alert tone={status.running ? "info" : behind.length ? "warning" : "success"}
          title={status.running ? "A release is running" : behind.length ? `${behind.length} customer(s) behind the code` : "Every customer is up to date"}>
          Code version {shortRevision(status.code_head)}. A customer behind the code sees "being upgraded" until it is migrated.
        </Alert>
      )}
      <Card title="Customers" padding="none">
        <DataTable dense rowKey="slug" rows={status?.customers || []} loading={!status && !error}
          columns={[
            { key: "name", header: "Customer", render: (c) => <span className={styles.cellMain}><strong>{c.name}</strong><span className={styles.cellSub}>{c.slug}</span></span> },
            { key: "status", header: "Status", render: (c) => <StatusPill status={c.status} size="sm" /> },
            { key: "revision", header: "Database version", render: (c) => <span className={styles.mono}>{shortRevision(c.revision)}</span> },
            { key: "behind", header: "", render: (c) => c.behind ? <Badge tone="warning" size="sm">Behind</Badge> : <Badge tone="success" size="sm">Up to date</Badge> },
          ]} />
      </Card>
      <Card title="Past releases" padding="none">
        <DataTable dense rows={runs || []} loading={!runs && !error} onRowClick={setSelected}
          emptyState={{ title: "No releases run from the console yet" }}
          columns={[
            { key: "started_at", header: "Started", minWidth: 150, render: (r) => when(r.started_at) },
            { key: "started_by", header: "By" },
            { key: "status", header: "Result", render: (r) => <StatusPill status={r.status} size="sm" /> },
            { key: "target_revision", header: "To version", render: (r) => <span className={styles.mono}>{shortRevision(r.target_revision)}</span> },
            { key: "canary", header: "Canary", render: (r) => r.canary || "default" },
          ]} />
      </Card>

      <Modal open={starting} onClose={() => setStarting(false)} size="sm" title="Start a release"
        subtitle="Run this right after deploying new code."
        footer={
          <>
            <Button onClick={() => setStarting(false)}>Cancel</Button>
            <Button variant="primary" iconLeft={Rocket} loading={busy} onClick={start}>Start</Button>
          </>
        }>
        <div className={styles.stack}>
          <FormField label="Canary customer" help="Migrated first and alone. Default: the original Staunch installation.">
            <Select isClearable options={(status?.customers || []).filter((c) => c.status === "Active" || c.status === "Suspended")
              .map((c) => ({ value: c.slug, label: `${c.name} (${c.slug})` }))} value={canary} onChange={setCanary} placeholder="Default" />
          </FormField>
          <Toggle checked={backup} onChange={setBackup} label="Back up each database just before migrating it"
            description="Needs BACKUP_DIR on the server; skipped when it is not set." />
        </div>
      </Modal>

      <Modal open={Boolean(selectedRun)} onClose={() => setSelected(null)} size="lg"
        title={selectedRun ? `Release #${selectedRun.id}` : ""}
        subtitle={selectedRun ? `${selectedRun.status}, started ${when(selectedRun.started_at)} by ${selectedRun.started_by}` : ""}
        footer={<Button onClick={() => setSelected(null)}>Close</Button>}>
        {selectedRun?.error && <Alert tone="danger" title="Release error">{selectedRun.error}</Alert>}
        {selectedRun?.status === "Running" && <Alert tone="info" title="Running">Results appear here when it finishes.</Alert>}
        <DataTable dense rowKey="slug" rows={selectedRun?.results || []}
          columns={[
            { key: "slug", header: "Customer" },
            { key: "ok", header: "Result", render: resultBadge },
            { key: "before", header: "From", render: (r) => <span className={styles.mono}>{shortRevision(r.before)}</span> },
            { key: "after", header: "To", render: (r) => <span className={styles.mono}>{shortRevision(r.after)}</span> },
            { key: "message", header: "Message", minWidth: 240, render: (r) => <span className={styles.mono}>{(r.message || "").slice(-400)}</span> },
          ]} />
      </Modal>
    </Page>
  );
};

export default ReleasesPage;
