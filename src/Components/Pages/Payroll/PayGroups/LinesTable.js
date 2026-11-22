import React from "react";
import { ArrowDown, ArrowUp, CircleAlert, Eye, EyeOff, ListOrdered, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, Button, DataTable, IconButton } from "../../../../ui";
import { KIND_LABELS, KIND_TONES, ROUNDINGS, issuesFor } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const roundingLabel = (ln) => {
  if (!ln.rounding || ln.rounding === "NONE") return "-";
  const label = ROUNDINGS.find((r) => r.value === ln.rounding)?.label || ln.rounding;
  return Number(ln.decimals) ? `${label}, ${ln.decimals} dp` : label;
};

const LinesTable = ({ lines, errors, onEdit, onMove, onRemove, onAdd }) => {
  const rows = lines.map((ln, index) => ({ ...ln, index, issues: issuesFor(errors, "lines", index) }));
  const columns = [
    { key: "index", header: "#", width: 44, render: (r) => <span className={styles.metaText}>{r.index + 1}</span> },
    {
      key: "name",
      header: "Line",
      minWidth: 160,
      render: (r) => (
        <span className={styles.nameCell}>
          <span className={styles.nameText}>{r.name || <em className={styles.metaText}>Unnamed</em>}</span>
          <span className={styles.codeText}>{r.code || "-"}</span>
        </span>
      ),
    },
    { key: "kind", header: "Kind", render: (r) => <Badge tone={KIND_TONES[r.kind] || "neutral"} size="sm">{KIND_LABELS[r.kind] || r.kind}</Badge> },
    {
      key: "formula",
      header: "Formula",
      minWidth: 240,
      render: (r) => (
        <span className={styles.formulaCell}>
          <code className={styles.formulaText}>{r.formula || "-"}</code>
          {r.condition && <span className={styles.conditionText}>only when {r.condition}</span>}
          {r.issues.length > 0 && (
            <span className={styles.lineError}>
              <CircleAlert aria-hidden="true" />
              {r.issues[0].message}
              {r.issues[0].position ? ` (character ${r.issues[0].position})` : ""}
              {r.issues.length > 1 ? ` +${r.issues.length - 1} more` : ""}
            </span>
          )}
        </span>
      ),
    },
    { key: "rounding", header: "Rounding", render: roundingLabel },
    {
      key: "show_on_payslip",
      header: "Payslip",
      align: "center",
      render: (r) =>
        r.show_on_payslip ? <Eye className={styles.iconOn} aria-label="Shown" /> : <EyeOff className={styles.iconOff} aria-label="Hidden" />,
    },
    { key: "statutory_tag", header: "Tag", render: (r) => (r.statutory_tag ? <Badge variant="outline" size="sm">{r.statutory_tag}</Badge> : "-") },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey="index"
      caption="Pay group lines in calculation order"
      onRowClick={(r) => onEdit(r.index)}
      rowClassName={(r) => (r.issues.length ? styles.rowError : undefined)}
      rowActions={(r) => (
        <span className={styles.rowActions}>
          <IconButton icon={ArrowUp} label="Move up" size="sm" disabled={r.index === 0} onClick={() => onMove(r.index, -1)} />
          <IconButton icon={ArrowDown} label="Move down" size="sm" disabled={r.index === lines.length - 1} onClick={() => onMove(r.index, 1)} />
          <IconButton icon={Pencil} label="Edit line" size="sm" onClick={() => onEdit(r.index)} />
          <IconButton icon={Trash2} label="Delete line" size="sm" onClick={() => onRemove(r.index)} />
        </span>
      )}
      emptyState={{
        icon: ListOrdered,
        title: "No lines yet",
        text: "Add an earning such as Basic, then deductions such as PF.",
        action: <Button size="sm" variant="primary" iconLeft={Plus} onClick={onAdd}>Add earning</Button>,
      }}
    />
  );
};

export default LinesTable;
