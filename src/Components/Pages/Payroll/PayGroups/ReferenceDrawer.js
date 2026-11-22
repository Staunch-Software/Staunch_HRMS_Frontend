// Searchable formula reference: this group's names, built-in variables, functions, inputs, operators, tags, rules.
import React, { useMemo, useState } from "react";
import { Alert, Drawer, SearchInput } from "../../../../ui";
import styles from "./PayGroups.module.css";

const groupEntries = (draft) => [
  ...draft.lines.filter((l) => l.code).map((l) => ({ name: l.code, sub: l.kind, text: `Line: ${l.name}` })),
  ...draft.constants.filter((c) => c.code).map((c) => ({ name: c.code, sub: "rate", text: `${c.label || ""} = ${c.value}` })),
  ...draft.lookups.filter((l) => l.code).map((l) => ({
    name: l.code, sub: "table", text: `${l.label || ""} (${l.rows.map((r) => `${r.key} = ${r.value}`).join(", ")})`, example: `LOOKUP(${l.code}, KEY)`,
  })),
  ...draft.employee_fields.filter((f) => f.code).map((f) => ({ name: f.code, sub: `employee field, ${f.type || "number"}`, text: f.label })),
];

const buildSections = (reference, draft) => [
  { title: "This pay group", items: groupEntries(draft) },
  { title: "Built-in variables", items: (reference?.variables || []).map((v) => ({ name: v.name, sub: `${v.type}, ${v.source}`, text: v.description })) },
  { title: "Functions", items: (reference?.functions || []).map((f) => ({ name: f.signature, text: f.description, example: f.example })) },
  { title: "Monthly inputs", items: (reference?.input_codes || []).map((c) => ({ name: c.code, sub: c.kind.toLowerCase(), text: `${c.label}. ${c.description}` })) },
  { title: "Operators", items: (reference?.operators || []).map((o) => ({ name: o.symbol, text: o.description })) },
  { title: "Statutory tags", items: (reference?.statutory_tags || []).map((t) => ({ name: t.tag, sub: t.kinds.join(" / ").toLowerCase(), text: t.description })) },
  { title: "Rules", items: (reference?.rules || []).map((r, i) => ({ name: `${i + 1}.`, text: r })) },
];

export const ReferenceList = ({ reference, draft }) => {
  const [query, setQuery] = useState("");
  const sections = useMemo(() => buildSections(reference, draft), [reference, draft]);
  const q = query.trim().toLowerCase();
  const filtered = sections
    .map((s) => ({ ...s, items: s.items.filter((i) => !q || `${i.name} ${i.sub || ""} ${i.text || ""} ${i.example || ""}`.toLowerCase().includes(q)) }))
    .filter((s) => s.items.length);

  return (
    <div className={styles.stack}>
      <SearchInput value={query} onChange={setQuery} placeholder="Search names, functions, rules" width="100%" />
      {!reference && <Alert tone="warning">The formula reference could not be loaded; only this group's names are listed.</Alert>}
      {filtered.length === 0 && <p className={styles.metaText}>Nothing matches "{query}".</p>}
      {filtered.map((s) => (
        <section key={s.title} className={styles.refSection}>
          <h3 className={styles.refTitle}>{s.title}</h3>
          <dl className={styles.refList}>
            {s.items.map((i, k) => (
              <div key={`${i.name}-${k}`} className={styles.refItem}>
                <dt>
                  <code>{i.name}</code>
                  {i.sub && <span className={styles.refSub}>{i.sub}</span>}
                </dt>
                <dd>
                  {i.text}
                  {i.example && (
                    <span className={styles.refExample}>
                      Example: <code>{i.example}</code>
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
};

const ReferenceDrawer = ({ open, onClose, reference, draft }) => (
  <Drawer open={open} onClose={onClose} size="lg" title="Formula reference" subtitle="Everything a formula can use. Formulas work like Excel: a leading = is optional.">
    <ReferenceList reference={reference} draft={draft} />
  </Drawer>
);

export default ReferenceDrawer;
