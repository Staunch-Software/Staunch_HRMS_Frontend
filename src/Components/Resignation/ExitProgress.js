// Read-only exit checklist grouped by category, and compact per-category progress chips.
import React from "react";
import styles from "./Resignation.module.css";
import { cx, formatDate } from "../../ui";
import { ItemPill } from "./ResignationPills";
import { CATEGORIES, exitProgress } from "../../services/resignationApiService";

export const CategoryChips = ({ items = [], categories }) => {
  const shown = CATEGORIES.filter((c) => !categories || categories.includes(c.value));
  return (
    <span className={styles.chips}>
      {shown.map((c) => {
        const { total, done } = exitProgress(items, c.value);
        if (!total) return null;
        return (
          <span key={c.value} className={cx(styles.chip, done === total && styles.chipDone)}>
            {c.label} {done}/{total}
          </span>
        );
      })}
    </span>
  );
};

const ExitProgress = ({ items = [], categories }) => {
  const groups = CATEGORIES.filter((c) => !categories || categories.includes(c.value))
    .map((c) => ({ ...c, items: items.filter((i) => i.category === c.value) }))
    .filter((g) => g.items.length);

  if (!groups.length) return <p className={styles.muted}>HR has not added any handover or exit checklist items yet.</p>;

  return (
    <div className={styles.groups}>
      {groups.map((group) => {
        const { total, done } = exitProgress(group.items);
        return (
          <section key={group.value} aria-label={group.label}>
            <div className={styles.groupHead}>
              <span>{group.label}</span>
              <span className={styles.groupCount}>{done} of {total} done</span>
            </div>
            <ul className={styles.items}>
              {group.items.map((item) => (
                <li key={item.id} className={styles.item}>
                  <span className={styles.itemMain}>
                    <span className={styles.itemTitle}>{item.title}</span>
                    {item.description && <span className={styles.muted}>{item.description}</span>}
                    {item.responsible_name && <span className={styles.muted}>Responsible: {item.responsible_name}</span>}
                    {item.completed_at && (
                      <span className={styles.muted}>
                        {item.status === "WAIVED" ? "Waived" : "Completed"} {formatDate(item.completed_at)}
                        {item.completed_by_name ? ` by ${item.completed_by_name}` : ""}
                      </span>
                    )}
                  </span>
                  <span className={styles.itemSide}><ItemPill status={item.status} size="sm" /></span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default ExitProgress;
