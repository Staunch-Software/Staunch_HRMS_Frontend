// "File format" panel shown next to every Excel import: the sheet layout,
// one line per column (required or not, what to enter, example) and the
// template download. Specs live in importFormats.js.
import React, { useState } from "react";
import { ChevronDown, Download, FileSpreadsheet } from "lucide-react";
import { Badge, Button } from "../../ui";
import { cx } from "../../ui/utils";
import styles from "./ImportFormatGuide.module.css";

const ColumnTable = ({ columns, byLetter }) => (
  <div className={styles.tableWrap}>
    <table className={styles.table}>
      <thead>
        <tr>
          {byLetter && <th scope="col" className={styles.letterCol}>Col</th>}
          <th scope="col">Column heading</th>
          {!byLetter && <th scope="col" className={styles.reqCol}>Required</th>}
          <th scope="col">What to enter</th>
          {!byLetter && <th scope="col">Example</th>}
        </tr>
      </thead>
      <tbody>
        {columns.map((c) => (
          <tr key={`${c.col || ""}${c.name}`}>
            {byLetter && <td className={styles.letter}>{c.col}</td>}
            <td className={styles.name}>
              {c.name}
              {c.aliases && <span className={styles.aliases}>Also read: {c.aliases}</span>}
            </td>
            {!byLetter && (
              <td>{c.required ? <Badge tone="danger" size="sm">Required</Badge> : <span className={styles.optional}>Optional</span>}</td>
            )}
            <td>{c.format}</td>
            {!byLetter && <td className={styles.example}>{c.example || ""}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const SheetSection = ({ sheet }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.sheet}>
      <button type="button" className={styles.sheetToggle} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <ChevronDown className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
        <span className={styles.sheetName}>{sheet.name}</span>
        <span className={styles.sheetMeta}>{sheet.meta}</span>
      </button>
      {open && <ColumnTable columns={sheet.columns} byLetter />}
    </div>
  );
};

const ImportFormatGuide = ({ spec, onTemplate, templateLabel = "Download template", templateBusy = false,
  templateDisabled = false, defaultOpen = false, className }) => {
  const [open, setOpen] = useState(defaultOpen);
  if (!spec) return null;

  return (
    <section className={cx(styles.guide, className)} aria-label={`File format: ${spec.title}`}>
      <div className={styles.header}>
        <button type="button" className={styles.toggle} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <FileSpreadsheet className={styles.icon} aria-hidden="true" />
          <span className={styles.titleBlock}>
            <span className={styles.title}>File format: {spec.title}</span>
            <span className={styles.summary}>{spec.summary}</span>
          </span>
          <ChevronDown className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
        </button>
        {onTemplate && (
          <Button size="sm" variant="soft" iconLeft={Download} onClick={onTemplate} loading={templateBusy}
            disabled={templateDisabled}>
            {templateLabel}
          </Button>
        )}
      </div>

      {open && (
        <div className={styles.body}>
          <dl className={styles.facts}>
            {spec.facts.map(([label, value]) => (
              <div key={label} className={styles.fact}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {spec.columns && <ColumnTable columns={spec.columns} />}
          {spec.sheets && (
            <div className={styles.sheets}>
              {spec.sheets.map((s) => <SheetSection key={s.name} sheet={s} />)}
            </div>
          )}
          {spec.notes && spec.notes.length > 0 && (
            <ul className={styles.notes}>
              {spec.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};

export default ImportFormatGuide;
