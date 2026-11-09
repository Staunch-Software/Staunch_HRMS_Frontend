// src/Components/Pages/Payroll/PayGroupsPage.js
//
// Location pay groups: list + a params editor generated from each group's
// param_spec (number / skill_table / bool / choice).
import React, { useCallback, useEffect, useState } from "react";
import styles from "./PayGroupsPage.module.css";
import { payGroupApiService, SKILL_LABELS, CALC_MODEL_LABELS } from "../../../services/payGroupApiService";

const SKILL_ORDER = ["HIGHLY_SKILLED", "SKILLED", "SEMI_SKILLED", "DEFAULT"];

const humanize = (key) => key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const skillRows = (table) => {
  const keys = Object.keys(table || {});
  // Always the three standard levels (blank = not offered); Default only when configured.
  const known = SKILL_ORDER.filter((k) => k !== "DEFAULT" || keys.includes(k));
  return [...known, ...keys.filter((k) => !SKILL_ORDER.includes(k)).sort()];
};

// Editable copy: numbers kept as strings while typing.
const toDraft = (group) => {
  const draft = {};
  Object.entries(group.paramSpec).forEach(([key, spec]) => {
    const value = group.params[key];
    if (spec.type === "number") draft[key] = value ?? "";
    else if (spec.type === "skill_table") {
      draft[key] = {};
      skillRows(value).forEach((k) => {
        draft[key][k] = value && value[k] !== undefined ? value[k] : "";
      });
    } else draft[key] = value;
  });
  return draft;
};

const fromDraft = (group, draft) => {
  const params = { ...group.params };
  Object.entries(group.paramSpec).forEach(([key, spec]) => {
    const value = draft[key];
    if (spec.type === "number") params[key] = value === "" ? null : Number(value);
    else if (spec.type === "skill_table") {
      params[key] = {};
      Object.entries(value || {}).forEach(([k, v]) => {
        if (v !== "" && v !== null) params[key][k] = Number(v);
      });
    } else params[key] = value;
  });
  return params;
};

const ParamField = ({ name, spec, value, onChange }) => {
  if (spec.type === "bool") {
    return (
      <div className={styles.field}>
        <label className={styles.checkboxLabel}>
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          {humanize(name)}
        </label>
        <small>{spec.description}</small>
      </div>
    );
  }
  if (spec.type === "choice") {
    return (
      <div className={styles.field}>
        <label htmlFor={`p-${name}`}>{humanize(name)}</label>
        <select id={`p-${name}`} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {(spec.choices || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <small>{spec.description}</small>
      </div>
    );
  }
  if (spec.type === "skill_table") {
    return (
      <div className={styles.field}>
        <label>{humanize(name)}</label>
        <table className={styles.skillGrid}>
          <tbody>
            {Object.keys(value || {}).map((skill) => (
              <tr key={skill}>
                <td>{SKILL_LABELS[skill] || humanize(skill.toLowerCase())}</td>
                <td>
                  <input
                    type="number"
                    step="any"
                    aria-label={`${name} ${skill}`}
                    value={value[skill]}
                    onChange={(e) => onChange({ ...value, [skill]: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <small>{spec.description}</small>
      </div>
    );
  }
  return (
    <div className={styles.field}>
      <label htmlFor={`p-${name}`}>{humanize(name)}</label>
      <input
        id={`p-${name}`}
        type="number"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <small>{spec.description}</small>
    </div>
  );
};

const PayGroupsPage = () => {
  const [groups, setGroups] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setGroups(await payGroupApiService.listPayGroups());
    } catch (err) {
      setError(err.message || "Failed to load pay groups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected = groups.find((g) => g.id === selectedId) || null;

  const select = (group) => {
    setSelectedId(group.id);
    setDraft({ name: group.name, isActive: group.isActive, params: toDraft(group) });
    setError("");
    setMessage("");
  };

  const setParam = (key, value) => setDraft((d) => ({ ...d, params: { ...d.params, [key]: value } }));

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await payGroupApiService.updatePayGroup(selected.id, {
        name: draft.name,
        isActive: draft.isActive,
        params: fromDraft(selected, draft.params),
      });
      setGroups((list) => list.map((g) => (g.id === updated.id ? updated : g)));
      setDraft({ name: updated.name, isActive: updated.isActive, params: toDraft(updated) });
      setMessage(`Saved ${updated.code}.`);
    } catch (err) {
      setError(err.message || "Failed to save the pay group.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Pay Groups</h1>
      <p className={styles.hint}>
        Each location or client contract is paid by its own pay group. Rates change with minimum-wage
        revisions — update them here; runs calculated afterwards use the new figures.
      </p>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Model</th>
              <th>Members</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr
                key={g.id}
                className={`${styles.row} ${g.id === selectedId ? styles.rowSelected : ""}`}
                onClick={() => select(g)}
              >
                <td className={styles.code}>{g.code}</td>
                <td>{g.name}</td>
                <td>{CALC_MODEL_LABELS[g.calcModel] || g.calcModel}</td>
                <td>{g.memberCount}</td>
                <td>
                  <span className={g.isActive ? styles.badgeActive : styles.badgeInactive}>
                    {g.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!selected && !loading && <p className={styles.meta}>Select a pay group to edit its rates.</p>}
      {error && !selected && <p className={styles.error}>{error}</p>}

      {selected && draft && (
        <div className={styles.editor}>
          <div className={styles.editorHeader}>
            <h2>
              {selected.code} — {CALC_MODEL_LABELS[selected.calcModel] || selected.calcModel}
            </h2>
            <span className={styles.meta}>{selected.description}</span>
          </div>
          {error && <p className={styles.error}>{error}</p>}
          {message && <p className={styles.success}>{message}</p>}
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor="pg-name">Name</label>
              <input id="pg-name" type="text" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                />
                Active
              </label>
              <small>Inactive groups cannot be assigned or run.</small>
            </div>
            {Object.entries(selected.paramSpec).map(([key, spec]) => (
              <ParamField key={key} name={key} spec={spec} value={draft.params[key]} onChange={(v) => setParam(key, v)} />
            ))}
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.secondaryButton} onClick={() => select(selected)} disabled={saving}>
              Reset
            </button>
            <button type="button" className={styles.primaryButton} onClick={save} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayGroupsPage;
