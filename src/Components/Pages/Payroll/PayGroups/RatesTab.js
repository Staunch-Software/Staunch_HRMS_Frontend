import React from "react";
import { Plus, Table2 } from "lucide-react";
import { Button, Card, EmptyState } from "../../../../ui";
import { issuesFor } from "./definitionUtils";
import ConstantsCard from "./ConstantsCard";
import LookupCard from "./LookupCard";
import styles from "./PayGroups.module.css";

const RatesTab = ({ draft, patch, errors }) => {
  const lookups = draft.lookups;
  const addLookup = () =>
    patch({ lookups: [...lookups, { code: "", label: "", key_label: "Skill", rows: [{ key: "", value: "" }], default: "" }] });

  return (
    <div className={styles.tabBody}>
      <ConstantsCard constants={draft.constants} onChange={(constants) => patch({ constants })} errors={errors} />
      <Card
        title="Lookup tables"
        subtitle="Values that depend on a key, e.g. day wage by skill level or shift allowance by shift. Formulas read them with LOOKUP(TABLE, KEY)."
        actions={<Button size="sm" iconLeft={Plus} onClick={addLookup}>Add table</Button>}
      >
        {lookups.length === 0 && (
          <EmptyState compact icon={Table2} title="No lookup tables" text="Example: SKILL_WAGE with rows SKILLED = 650, SEMI_SKILLED = 600, used as LOOKUP(SKILL_WAGE, SKILL)." />
        )}
      </Card>
      {lookups.map((lk, i) => (
        <LookupCard
          key={i}
          lookup={lk}
          issues={issuesFor(errors, "lookups", i)}
          onChange={(next) => patch({ lookups: lookups.map((x, j) => (j === i ? next : x)) })}
          onRemove={() => patch({ lookups: lookups.filter((_, j) => j !== i) })}
        />
      ))}
    </div>
  );
};

export default RatesTab;
