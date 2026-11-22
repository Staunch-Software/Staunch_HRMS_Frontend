// Clickable names grouped by source; a click inserts the name at the caret.
import React, { useState } from "react";
import { cx } from "../../../../ui";
import styles from "./PayGroups.module.css";

const FormulaChips = ({ groups, onInsert }) => {
  const [groupId, setGroupId] = useState(groups[0]?.id);
  const group = groups.find((g) => g.id === groupId) || groups[0];
  if (!group) return null;
  return (
    <div className={styles.chipsBox}>
      <div className={styles.chipTabs} role="tablist" aria-label="Insert a name">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === group.id}
            className={cx(styles.chipTab, g.id === group.id && styles.chipTabActive)}
            onClick={() => setGroupId(g.id)}
          >
            {g.label}
            <span className={styles.chipCount}>{g.items.length}</span>
          </button>
        ))}
      </div>
      <div className={styles.chips}>
        {group.items.length === 0 && <span className={styles.metaText}>{group.empty || "Nothing to insert."}</span>}
        {group.items.map((item) => (
          <button
            key={item.name}
            type="button"
            className={styles.chip}
            title={[item.hint, item.description, item.example && `Example: ${item.example}`].filter(Boolean).join("\n")}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsert(item)}
          >
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FormulaChips;
