import React, { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, formatDate, formatTime } from "../../../../ui";
import { payGroupApiService } from "../../../../services/payGroupApiService";
import VersionDrawer from "./VersionDrawer";
import styles from "./PayGroups.module.css";

const HistoryTab = ({ group, onRestore }) => {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setVersions(await payGroupApiService.listVersions(group.id));
    } catch (err) {
      setError(err.message || "Could not load the history.");
    } finally {
      setLoading(false);
    }
  }, [group.id]);

  useEffect(() => {
    load();
  }, [load, group.version]);

  const columns = [
    {
      key: "version",
      header: "Version",
      render: (v) => (
        <span className={styles.versionCell}>
          v{v.version}
          {v.version === group.version && <Badge tone="success" size="sm">Current</Badge>}
        </span>
      ),
    },
    { key: "changed_at", header: "Saved", render: (v) => `${formatDate(v.changed_at)} ${formatTime(v.changed_at)}` },
    { key: "changed_by", header: "By", render: (v) => v.changed_by || "-" },
    { key: "note", header: "Note", minWidth: 200, render: (v) => v.note || <span className={styles.metaText}>No note</span> },
    { key: "lines_count", header: "Lines", align: "right" },
  ];

  return (
    <div className={styles.tabBody}>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title="Saved versions" subtitle="Every save keeps the previous definition. Past payroll runs record the version they used.">
        <DataTable
          columns={columns}
          rows={versions}
          rowKey="version"
          loading={loading}
          caption="Saved versions"
          onRowClick={(v) => setViewing(v.version)}
          rowActions={(v) => <Button size="sm" variant="ghost" onClick={() => setViewing(v.version)}>View</Button>}
          emptyState={{ icon: History, title: "No saved versions", text: "Versions appear here after the first save." }}
        />
      </Card>
      <VersionDrawer
        groupId={group.id}
        version={viewing}
        current={viewing === group.version}
        onClose={() => setViewing(null)}
        onRestore={(definition) => {
          onRestore(definition, viewing);
          setViewing(null);
        }}
      />
    </div>
  );
};

export default HistoryTab;
