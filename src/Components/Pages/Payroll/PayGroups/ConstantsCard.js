import React from "react";
import { Percent, Plus, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, IconButton, NumberInput, TextInput } from "../../../../ui";
import { issuesFor, normCode } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const ConstantsCard = ({ constants, onChange, errors }) => {
  const set = (i, key, value) => onChange(constants.map((c, j) => (j === i ? { ...c, [key]: value } : c)));
  const add = () => onChange([...constants, { code: "", label: "", value: "" }]);
  const remove = (i) => onChange(constants.filter((_, j) => j !== i));

  return (
    <Card
      title="Rates"
      subtitle="Fixed numbers used by formulas, e.g. PF_RATE = 0.12 or PF_CEILING = 15000. Change a rate here instead of editing every formula."
      actions={<Button size="sm" iconLeft={Plus} onClick={add}>Add rate</Button>}
    >
      {constants.length === 0 ? (
        <EmptyState compact icon={Percent} title="No rates yet" text="Add a rate, then use its code in any formula." />
      ) : (
        <div className={styles.editTable} role="table" aria-label="Rates">
          <div className={`${styles.editRow} ${styles.editHead} ${styles.cols3}`} role="row">
            <span role="columnheader">Code</span>
            <span role="columnheader">Label</span>
            <span role="columnheader">Value</span>
            <span />
          </div>
          {constants.map((c, i) => {
            const issues = issuesFor(errors, "constants", i);
            return (
              <div key={i} className={styles.editRowWrap}>
                <div className={`${styles.editRow} ${styles.cols3}`} role="row">
                  <TextInput size="sm" aria-label="Code" inputClassName={styles.mono} value={c.code || ""} onChange={(e) => set(i, "code", normCode(e.target.value))} placeholder="PF_RATE" invalid={issues.some((e) => e.path.endsWith(".code"))} />
                  <TextInput size="sm" aria-label="Label" value={c.label || ""} onChange={(e) => set(i, "label", e.target.value)} placeholder="PF rate" />
                  <NumberInput size="sm" aria-label="Value" value={c.value ?? ""} onChange={(e) => set(i, "value", e.target.value)} placeholder="0.12" invalid={issues.some((e) => e.path.endsWith(".value"))} />
                  <IconButton icon={Trash2} label="Delete rate" size="sm" onClick={() => remove(i)} />
                </div>
                {issues.map((e, k) => (
                  <p key={k} className={styles.lineError}>{e.message}</p>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default ConstantsCard;
