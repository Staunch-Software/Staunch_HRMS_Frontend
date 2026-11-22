// Read-only view of one saved version's definition.
import React, { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Alert, Badge, Button, DataTable, Drawer, KeyValue, Skeleton, formatDate } from "../../../../ui";
import { payGroupApiService } from "../../../../services/payGroupApiService";
import { KIND_LABELS, KIND_TONES } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const lineColumns = [
  {
    key: "code",
    header: "Line",
    render: (l) => (
      <span className={styles.nameCell}>
        <span className={styles.nameText}>{l.name}</span>
        <span className={styles.codeText}>{l.code}</span>
      </span>
    ),
  },
  { key: "kind", header: "Kind", render: (l) => <Badge tone={KIND_TONES[l.kind]} size="sm">{KIND_LABELS[l.kind] || l.kind}</Badge> },
  {
    key: "formula",
    header: "Formula",
    render: (l) => (
      <span className={styles.formulaCell}>
        <code className={styles.formulaText}>{l.formula}</code>
        {l.condition && <span className={styles.conditionText}>only when {l.condition}</span>}
      </span>
    ),
  },
];

const VersionDrawer = ({ groupId, version, current, onClose, onRestore }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (version === null || version === undefined) return;
    setData(null);
    setError("");
    payGroupApiService
      .getVersion(groupId, version)
      .then(setData)
      .catch((err) => setError(err.message || "Could not load this version."));
  }, [groupId, version]);

  const d = data?.definition || {};
  return (
    <Drawer
      open={version !== null && version !== undefined}
      onClose={onClose}
      size="xl"
      title={`Version ${version}`}
      subtitle={data ? `Saved ${formatDate(data.changed_at)} by ${data.changed_by || "unknown"}${data.note ? ` · ${data.note}` : ""}` : undefined}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {!current && (
            <Button variant="primary" iconLeft={RotateCcw} disabled={!data} onClick={() => onRestore(d)}>
              Load into editor
            </Button>
          )}
        </>
      }
    >
      {error && <Alert tone="danger">{error}</Alert>}
      {!data && !error && <Skeleton lines={8} />}
      {data && (
        <div className={styles.stack}>
          <KeyValue
            columns={3}
            items={[
              { label: "Standard days", value: d.standard_days },
              { label: "Attendance", value: d.attendance_source },
              { label: "Net rounding", value: d.net_rounding },
              { label: "TDS", value: d.tds_enabled === false ? "Off" : "On" },
              { label: "PF / ESI default", value: `${d.pf_applicable_default ? "Yes" : "No"} / ${d.esi_applicable_default ? "Yes" : "No"}` },
              { label: "Rates", value: (d.constants || []).map((c) => `${c.code} = ${c.value}`).join(", ") || "-" },
            ]}
          />
          <DataTable dense columns={lineColumns} rows={d.lines || []} rowKey={(l, i) => `${l.code}-${i}`} caption={`Lines of version ${version}`} />
          {(d.lookups || []).map((lk) => (
            <p key={lk.code} className={styles.metaText}>
              <strong>{lk.label || lk.code}</strong> ({lk.code}): {(lk.rows || []).map((r) => `${r.key} = ${r.value}`).join(", ")}
              {lk.default !== null && lk.default !== undefined ? `; default ${lk.default}` : ""}
            </p>
          ))}
        </div>
      )}
    </Drawer>
  );
};

export default VersionDrawer;
