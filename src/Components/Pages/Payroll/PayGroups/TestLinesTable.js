// Line-by-line trace of a test calculation; each row expands to the values its formula used.
import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge, Card, cx, formatNumber } from "../../../../ui";
import { KIND_LABELS, KIND_TONES } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const show = (v) => (typeof v === "number" ? formatNumber(v) : v === null || v === undefined || v === "" ? "blank" : String(v));

const Detail = ({ line }) => (
  <div className={styles.traceDetail}>
    <div>
      <span className={styles.metaText}>Formula</span> <code className={styles.formulaText}>{line.formula}</code>
    </div>
    {line.condition && (
      <div>
        <span className={styles.metaText}>Only when</span> <code className={styles.formulaText}>{line.condition}</code>{" "}
        <Badge size="sm" tone={line.condition_result ? "success" : "neutral"}>{line.condition_result ? "true" : "false"}</Badge>
      </div>
    )}
    {Object.keys(line.variables || {}).length > 0 ? (
      <dl className={styles.traceVars}>
        {Object.entries(line.variables).map(([name, value]) => (
          <div key={name}>
            <dt><code>{name}</code></dt>
            <dd className="tabular-nums">{show(value)}</dd>
          </div>
        ))}
      </dl>
    ) : (
      <span className={styles.metaText}>Uses no variables.</span>
    )}
  </div>
);

const TestLinesTable = ({ lines, errorLine }) => {
  const [open, setOpen] = useState({});
  const toggle = (code) => setOpen((prev) => ({ ...prev, [code]: !prev[code] }));
  return (
    <Card padding="none" title="Line by line" subtitle="In calculation order. Expand a line to see the values its formula used.">
      <div className={styles.traceScroll}>
        <table className={styles.traceTable}>
          <thead>
            <tr>
              <th scope="col">Line</th>
              <th scope="col">Kind</th>
              <th scope="col" className={styles.num}>Amount</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((ln, i) => {
              const failed = errorLine && String(errorLine).toUpperCase() === String(ln.code).toUpperCase() && i === lines.length - 1;
              const expanded = open[ln.code] || failed;
              return (
                <React.Fragment key={`${ln.code}-${i}`}>
                  <tr className={cx(failed && styles.rowError, !ln.included && styles.rowMuted)}>
                    <td>
                      <button type="button" className={styles.expandBtn} aria-expanded={Boolean(expanded)} onClick={() => toggle(ln.code)}>
                        {expanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                        <span className={styles.nameCell}>
                          <span className={styles.nameText}>{ln.name}</span>
                          <span className={styles.codeText}>{ln.code}{ln.statutory_tag ? ` · ${ln.statutory_tag}` : ""}</span>
                        </span>
                      </button>
                    </td>
                    <td><Badge size="sm" tone={KIND_TONES[ln.kind]}>{KIND_LABELS[ln.kind] || ln.kind}</Badge></td>
                    <td className={cx(styles.num, "tabular-nums")}>{failed ? "-" : formatNumber(ln.value)}</td>
                    <td>
                      {failed ? (
                        <Badge size="sm" tone="danger">Error</Badge>
                      ) : ln.included ? (
                        <Badge size="sm" tone="success">{ln.shown ? "On payslip" : "Calculated"}</Badge>
                      ) : (
                        <Badge size="sm" tone="neutral">Left out: {ln.omitted_reason}</Badge>
                      )}
                    </td>
                  </tr>
                  {expanded && (
                    <tr className={styles.traceDetailRow}>
                      <td colSpan={4}><Detail line={ln} /></td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default TestLinesTable;
