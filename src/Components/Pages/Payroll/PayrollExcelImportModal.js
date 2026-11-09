// src/Components/Pages/Payroll/PayrollExcelImportModal.js
//
// Monthly payroll workbook import: month + file -> preview grouped by sheet
// (pay group) with match badges -> HR resolves Ambiguous/Unmatched rows (or
// corrects a name match, or skips a row) -> commit -> summary with links to
// the Draft runs created per pay group.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import styles from "./PayrollExcelImportModal.module.css";
import modalStyles from "./ModalStyles.module.css";
import { payGroupApiService } from "../../../services/payGroupApiService";
import { employeeApiService } from "../../../services/employeeApiService";

const STATUS_LABEL = {
  MATCHED_BY_ID: "Matched by ID",
  MATCHED_BY_NAME: "Matched by name",
  AMBIGUOUS: "Ambiguous",
  UNMATCHED: "Unmatched",
};
const NEEDS_REVIEW = ["AMBIGUOUS", "UNMATCHED"];

const rowKey = (sheet, row) => `${sheet}|${row.row_number}`;
const money = (v) => (v === null || v === undefined ? "—" : `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);
const pct = (score) => (score === null || score === undefined ? "" : ` ${Math.round(score * 100)}%`);
const previousMonth = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
};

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
      <input
        type="text"
        placeholder="Search employee by name or ID..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search employee"
      />
      {matches.length > 0 && (
        <ul className={styles.pickerList}>
          {matches.map((e) => (
            <li
              key={e.id}
              onClick={() => {
                onPick({ employeeId: Number(e.id), label: `${e.firstName || ""} ${e.lastName || ""} (${e.employeeId})` });
                setQuery("");
              }}
            >
              {e.firstName} {e.lastName} <span className={styles.muted}>({e.employeeId}{e.status !== "Active" ? `, ${e.status}` : ""})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const PreviewRow = ({ sheet, row, decision, setDecision, employees }) => {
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
    <tr className={skipped ? styles.skipped : undefined}>
      <td>{row.row_number}</td>
      <td>
        {row.excel_name || <span className={styles.muted}>(no name)</span>}
        {row.excel_id && <div className={styles.muted}>{row.excel_id}</div>}
      </td>
      <td>
        {chosen ? (
          <span className={`${styles.badge} ${styles.RESOLVED}`}>Resolved by you</span>
        ) : (
          <span className={`${styles.badge} ${styles[row.match_status]}`}>
            {STATUS_LABEL[row.match_status]}
            {row.match_status === "MATCHED_BY_NAME" ? pct(row.score) : ""}
          </span>
        )}
      </td>
      <td>
        {chosen && (
          <>
            {chosen.label}{" "}
            <button type="button" className={styles.linkButton} onClick={() => setDecision(null)}>
              undo
            </button>
          </>
        )}
        {!chosen && row.employee_id && !editing && (
          <>
            {row.employee_name} <span className={styles.muted}>({row.employee_code})</span>{" "}
            {!skipped && (
              <button type="button" className={styles.linkButton} onClick={() => setEditing(true)}>
                change
              </button>
            )}
          </>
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
        <label>
          <input
            type="checkbox"
            checked={!!skipped}
            onChange={(e) => setDecision(e.target.checked ? { skip: true } : null)}
          />{" "}
          Skip
        </label>
      </td>
    </tr>
  );
};

const PayrollExcelImportModal = ({ onClose, onCommitted }) => {
  const [period, setPeriod] = useState(previousMonth());
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [reviewOnly, setReviewOnly] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    employeeApiService.getEmployees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const runPreview = async () => {
    if (!file || !period) {
      setError("Choose the payroll month and the workbook first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setPreview(await payGroupApiService.previewPayrollImport(file, period));
      setDecisions({});
    } catch (err) {
      setError(err.message || "Preview failed.");
    } finally {
      setBusy(false);
    }
  };

  const setDecision = (key) => (d) =>
    setDecisions((prev) => {
      const next = { ...prev };
      if (d) next[key] = d;
      else delete next[key];
      return next;
    });

  const counts = useMemo(() => {
    if (!preview) return null;
    let ready = 0;
    let review = 0;
    let skipped = 0;
    preview.sheets.forEach((s) =>
      s.rows.forEach((r) => {
        const d = decisions[rowKey(s.sheet, r)];
        if (d?.skip) skipped += 1;
        else if (d?.employeeId || !NEEDS_REVIEW.includes(r.match_status)) ready += 1;
        else review += 1;
      })
    );
    return { ready, review, skipped };
  }, [preview, decisions]);

  const commit = async () => {
    setBusy(true);
    setError("");
    try {
      const payload = [];
      preview.sheets.forEach((s) =>
        s.rows.forEach((r) => {
          const d = decisions[rowKey(s.sheet, r)];
          if (d?.skip) payload.push({ sheet: s.sheet, row_number: r.row_number, skip: true });
          else if (d?.employeeId) payload.push({ sheet: s.sheet, row_number: r.row_number, employee_id: d.employeeId });
        })
      );
      const res = await payGroupApiService.commitPayrollImport(preview.batch_id, payload);
      setResult(res);
      if (onCommitted) onCommitted(res);
    } catch (err) {
      setError(err.message || "Commit failed.");
    } finally {
      setBusy(false);
    }
  };

  // Portal: the main content area is its own stacking context below the sidebar.
  return createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={modalStyles.modalHeader}>
          <h3 className={modalStyles.modalTitle}>Import Payroll Excel</h3>
          <button className={modalStyles.closeButton} onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        <div className={modalStyles.modalBody}>
          {error && <p className={modalStyles.errorTextModal} style={{ marginTop: 0 }}>{error}</p>}

          {result ? (
            <div className={styles.result}>
              <p>
                Imported <strong>{result.committed}</strong> employees for {result.period}: {result.profiles_created} new pay
                profile(s), {result.profiles_unchanged} unchanged; {result.inputs_created} monthly input(s) created,{" "}
                {result.inputs_updated} updated.
              </p>
              <h4>Payroll runs (Draft — calculate them next)</h4>
              <ul>
                {result.runs.map((r) => (
                  <li key={r.run_id}>
                    <Link to={`/app/payroll/run-payroll/${r.run_id}`} onClick={onClose}>
                      Run #{r.run_id} — {r.pay_group_code}
                    </Link>{" "}
                    <span className={styles.muted}>
                      ({r.employees} employee(s), {r.created ? "created" : "reused"})
                    </span>
                  </li>
                ))}
              </ul>
              {result.skipped.length > 0 && (
                <>
                  <h4>Skipped rows ({result.skipped.length})</h4>
                  <ul>
                    {result.skipped.map((s) => (
                      <li key={`${s.sheet}|${s.row_number}`}>
                        {s.sheet} row {s.row_number} {s.excel_name ? `(${s.excel_name})` : ""}: {s.reason}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <>
              <div className={styles.controls}>
                <div>
                  <label htmlFor="import-period">Payroll month</label>
                  <input id="import-period" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="import-file">Payroll workbook (.xlsx)</label>
                  <input
                    id="import-file"
                    type="file"
                    accept=".xlsx"
                    onChange={(e) => {
                      setFile(e.target.files[0] || null);
                      setPreview(null);
                    }}
                  />
                </div>
                <button type="button" className={modalStyles.saveButton} onClick={runPreview} disabled={busy || !file}>
                  {busy && !preview ? "Reading..." : "Preview"}
                </button>
              </div>

              {preview && (
                <>
                  {preview.warnings.map((w) => (
                    <p key={w} className={styles.muted}>
                      {w}
                    </p>
                  ))}
                  <div className={styles.summaryBar}>
                    <span className={`${styles.badge} ${styles.MATCHED_BY_ID}`}>{preview.summary.total.MATCHED_BY_ID} by ID</span>
                    <span className={`${styles.badge} ${styles.MATCHED_BY_NAME}`}>{preview.summary.total.MATCHED_BY_NAME} by name</span>
                    <span className={`${styles.badge} ${styles.AMBIGUOUS}`}>{preview.summary.total.AMBIGUOUS} ambiguous</span>
                    <span className={`${styles.badge} ${styles.UNMATCHED}`}>{preview.summary.total.UNMATCHED} unmatched</span>
                    <span>
                      Ready: <strong>{counts.ready}</strong> · Still needs review: <strong>{counts.review}</strong> (skipped on
                      commit) · Skipped: {counts.skipped}
                    </span>
                    <label style={{ marginLeft: "auto" }}>
                      <input type="checkbox" checked={reviewOnly} onChange={(e) => setReviewOnly(e.target.checked)} /> Needs
                      review only
                    </label>
                  </div>
                  {preview.sheets.map((s) => {
                    const rows = reviewOnly
                      ? s.rows.filter((r) => NEEDS_REVIEW.includes(r.match_status) || (r.notes || []).length > 0)
                      : s.rows;
                    if (reviewOnly && rows.length === 0) return null;
                    return (
                      <div className={styles.sheet} key={s.sheet}>
                        <h4 className={styles.sheetTitle}>
                          {s.sheet} <span className={styles.sheetMeta}>→ {s.pay_group_name || s.pay_group_code} · {s.rows.length} rows</span>
                        </h4>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>Row</th>
                              <th>Excel name / ID</th>
                              <th>Match</th>
                              <th>Employee</th>
                              <th className={styles.num}>Excel net</th>
                              <th className={styles.num}>System net</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((r) => (
                              <PreviewRow
                                key={rowKey(s.sheet, r)}
                                sheet={s.sheet}
                                row={r}
                                decision={decisions[rowKey(s.sheet, r)]}
                                setDecision={setDecision(rowKey(s.sheet, r))}
                                employees={employees}
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
        <div className={modalStyles.modalActions}>
          <button type="button" className={modalStyles.cancelButton} onClick={onClose}>
            {result ? "Close" : "Cancel"}
          </button>
          {preview && !result && (
            <button type="button" className={modalStyles.saveButton} onClick={commit} disabled={busy || counts.ready === 0}>
              {busy ? "Importing..." : `Commit ${counts.ready} row(s)`}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PayrollExcelImportModal;
