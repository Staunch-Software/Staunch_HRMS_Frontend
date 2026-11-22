// One lookup table: key -> value rows plus an optional default.
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Card, FormField, IconButton, NumberInput, TextInput } from "../../../../ui";
import { FormGrid } from "../../../Shared/FormLayout";
import { normCode } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const LookupCard = ({ lookup, issues, onChange, onRemove }) => {
  const set = (key, value) => onChange({ ...lookup, [key]: value });
  const setRow = (i, key, value) => set("rows", lookup.rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const rowIssues = (i) => issues.filter((e) => e.path.includes(`.rows[${i}]`));
  const tableIssues = issues.filter((e) => !e.path.includes(".rows["));
  const code = lookup.code || "TABLE";

  return (
    <Card
      title={lookup.label || lookup.code || "New table"}
      subtitle={<>Use as <code className={styles.inlineCode}>LOOKUP({code}, {lookup.key_label ? normCode(lookup.key_label) : "KEY"})</code></>}
      actions={<IconButton icon={Trash2} label="Delete table" size="sm" onClick={onRemove} />}
    >
      <div className={styles.stack}>
        <FormGrid columns={3}>
          <FormField label="Code" required>
            <TextInput size="sm" inputClassName={styles.mono} value={lookup.code || ""} onChange={(e) => set("code", normCode(e.target.value))} placeholder="SKILL_WAGE" />
          </FormField>
          <FormField label="Label">
            <TextInput size="sm" value={lookup.label || ""} onChange={(e) => set("label", e.target.value)} placeholder="Day wage by skill" />
          </FormField>
          <FormField label="Key name" help="What the keys are, e.g. Skill or Shift.">
            <TextInput size="sm" value={lookup.key_label || ""} onChange={(e) => set("key_label", e.target.value)} placeholder="Skill" />
          </FormField>
        </FormGrid>
        <div className={styles.editTable} role="table" aria-label={`${lookup.label || code} rows`}>
          <div className={`${styles.editRow} ${styles.editHead} ${styles.cols2}`} role="row">
            <span role="columnheader">{lookup.key_label || "Key"}</span>
            <span role="columnheader">Value</span>
            <span />
          </div>
          {lookup.rows.map((row, i) => (
            <div key={i} className={styles.editRowWrap}>
              <div className={`${styles.editRow} ${styles.cols2}`} role="row">
                <TextInput size="sm" aria-label="Key" value={row.key ?? ""} onChange={(e) => setRow(i, "key", e.target.value)} placeholder="SKILLED" invalid={rowIssues(i).length > 0} />
                <NumberInput size="sm" aria-label="Value" value={row.value ?? ""} onChange={(e) => setRow(i, "value", e.target.value)} placeholder="650" />
                <IconButton icon={Trash2} label="Delete row" size="sm" onClick={() => set("rows", lookup.rows.filter((_, j) => j !== i))} />
              </div>
              {rowIssues(i).map((e, k) => <p key={k} className={styles.lineError}>{e.message}</p>)}
            </div>
          ))}
        </div>
        <div className={styles.lookupFooter}>
          <Button size="sm" iconLeft={Plus} onClick={() => set("rows", [...lookup.rows, { key: "", value: "" }])}>Add row</Button>
          <FormField label="Default when no key matches" optional layout="horizontal" help="Blank = the employee's calculation stops with an error.">
            <NumberInput size="sm" value={lookup.default ?? ""} onChange={(e) => set("default", e.target.value)} />
          </FormField>
        </div>
        {tableIssues.map((e, k) => <p key={k} className={styles.lineError}>{e.message}</p>)}
      </div>
    </Card>
  );
};

export default LookupCard;
