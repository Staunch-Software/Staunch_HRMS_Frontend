import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge, Button, Checkbox, TextInput } from "../../../../ui";
import { cx } from "../../../../ui/utils";
import { money } from "../runFormat";
import styles from "../PayrollExcelImportModal.module.css";

export const STATUS_LABEL = {
  MATCHED_BY_ID: "Matched by ID",
  MATCHED_BY_NAME: "Matched by name",
  AMBIGUOUS: "Ambiguous",
  UNMATCHED: "Unmatched",
};
export const STATUS_TONE = { MATCHED_BY_ID: "success", MATCHED_BY_NAME: "info", AMBIGUOUS: "warning", UNMATCHED: "danger" };
export const NEEDS_REVIEW = ["AMBIGUOUS", "UNMATCHED"];

const pct = (score) => (score === null || score === undefined ? "" : ` ${Math.round(score * 100)}%`);

const EmployeePicker = ({ employees, onPick }) => {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return employees
      .filter((e) => `${e.firstName || ""} ${e.lastName || ""} ${e.employeeId || ""}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [employees, query]);
  return (
    <div className={styles.picker}>
      <TextInput
        size="sm"
        iconLeft={Search}
        placeholder="Search employee by name or ID..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search employee"
      />
      {matches.length > 0 && (
        <ul className={styles.pickerList}>
          {matches.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                className={styles.pickerItem}
                onClick={() => {
                  onPick({ employeeId: Number(e.id), label: `${e.firstName || ""} ${e.lastName || ""} (${e.employeeId})` });
                  setQuery("");
                }}
              >
                {e.firstName} {e.lastName}{" "}
                <span className={styles.muted}>
                  ({e.employeeId}
                  {e.status !== "Active" ? `, ${e.status}` : ""})
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const ImportPreviewRow = ({ row, decision, setDecision, employees }) => {
  const [editing, setEditing] = useState(false);
  const skipped = decision?.skip;
  const chosen = decision?.employeeId ? decision : null;
  const pick = (d) => {
    setDecision(d);
    setEditing(false);
  };
  const needsReview = NEEDS_REVIEW.includes(row.match_status);
  const showPicker = !skipped && !chosen && (needsReview || editing);

  return (
    <tr className={cx(skipped && styles.skipped, !skipped && !chosen && needsReview && styles.reviewRow)}>
      <td className={styles.num}>{row.row_number}</td>
      <td>
        {row.excel_name || <span className={styles.muted}>(no name)</span>}
        {row.excel_id && <div className={styles.muted}>{row.excel_id}</div>}
      </td>
      <td>
        {chosen ? (
          <Badge tone="primary" size="sm">Resolved by you</Badge>
        ) : (
          <Badge tone={STATUS_TONE[row.match_status] || "neutral"} size="sm">
            {STATUS_LABEL[row.match_status]}
            {row.match_status === "MATCHED_BY_NAME" ? pct(row.score) : ""}
          </Badge>
        )}
      </td>
      <td className={styles.employeeCell}>
        {chosen && (
          <span className={styles.inline}>
            {chosen.label}
            <Button variant="link" size="sm" onClick={() => setDecision(null)}>Undo</Button>
          </span>
        )}
        {!chosen && row.employee_id && !editing && (
          <span className={styles.inline}>
            {row.employee_name} <span className={styles.muted}>({row.employee_code})</span>
            {!skipped && <Button variant="link" size="sm" onClick={() => setEditing(true)}>Change</Button>}
          </span>
        )}
        {showPicker && (
          <>
            {row.candidates.length > 0 && (
              <div className={styles.candidates}>
                {row.candidates.map((c) => (
                  <button
                    type="button"
                    key={c.employee_id}
                    className={styles.chip}
                    title={c.status && c.status !== "Active" ? c.status : undefined}
                    onClick={() => pick({ employeeId: c.employee_id, label: `${c.name} (${c.employee_code})` })}
                  >
                    {c.name} ({c.employee_code}){pct(c.score)}
                  </button>
                ))}
              </div>
            )}
            <EmployeePicker employees={employees} onPick={pick} />
          </>
        )}
        {row.notes.length > 0 && (
          <ul className={styles.notes}>
            {row.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}
      </td>
      <td className={styles.num}>{money(row.excel_net_pay)}</td>
      <td className={styles.num}>{money(row.computed_net_pay)}</td>
      <td>
        <Checkbox
          label="Skip"
          checked={!!skipped}
          onChange={(e) => setDecision(e.target.checked ? { skip: true } : null)}
        />
      </td>
    </tr>
  );
};

export default ImportPreviewRow;
