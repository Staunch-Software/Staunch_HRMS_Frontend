// Monospace formula input with autocomplete, insertable name chips and error position marker.
import React, { useMemo, useRef, useState } from "react";
import { cx } from "../../../../ui";
import { allNames, enclosingFunction, suggest } from "./formulaNames";
import FormulaChips from "./FormulaChips";
import styles from "./PayGroups.module.css";

const wordBefore = (text, caret) => {
  const m = /[A-Za-z_][A-Za-z0-9_]*$/.exec(text.slice(0, caret));
  return m ? m[0] : "";
};

const ErrorMarker = ({ text, issue }) => {
  if (!issue?.position) return null;
  const at = Math.min(Math.max(issue.position - 1, 0), text.length);
  return (
    <div className={styles.errorMarker} aria-hidden="true">
      <code>
        {text.slice(0, at)}
        <mark>{text.slice(at, at + 1) || " "}</mark>
        {text.slice(at + 1)}
      </code>
    </div>
  );
};

const FormulaEditor = ({ id, value, onChange, groups, issue, rows = 3, placeholder, showChips = true, describedBy }) => {
  const ref = useRef(null);
  const [caret, setCaret] = useState(0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const names = useMemo(() => allNames(groups), [groups]);
  const text = value || "";
  const word = wordBefore(text, caret);
  const matches = open ? suggest(names, word) : [];
  const fnName = enclosingFunction(text, caret);
  const fn = fnName && names.find((n) => n.group === "Functions" && n.name === fnName);

  const sync = (e) => setCaret(e.target.selectionStart ?? 0);

  const insert = (item, replaceWord = false) => {
    const el = ref.current;
    const start = replaceWord ? caret - word.length : el?.selectionStart ?? text.length;
    const end = replaceWord ? caret : el?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + item.insert + text.slice(end);
    const pos = start + item.insert.length;
    onChange(next);
    setOpen(false);
    setCaret(pos);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  };

  const onKeyDown = (e) => {
    if (!matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      insert(matches[active] || matches[0], true);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className={styles.formulaEditor}>
      <div className={styles.formulaInputWrap}>
        <textarea
          id={id}
          ref={ref}
          rows={rows}
          value={text}
          spellCheck={false}
          autoComplete="off"
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={issue ? true : undefined}
          aria-autocomplete="list"
          className={cx(styles.formulaInput, issue && styles.formulaInputError)}
          onChange={(e) => {
            onChange(e.target.value);
            sync(e);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onClick={sync}
          onKeyUp={sync}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {matches.length > 0 && (
          <ul className={styles.suggestions} role="listbox" aria-label="Suggestions">
            {matches.map((m, i) => (
              <li key={`${m.group}-${m.name}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  className={cx(styles.suggestion, i === active && styles.suggestionActive)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insert(m, true)}
                >
                  <code>{m.name}</code>
                  <span>{m.group}{m.hint ? ` · ${m.hint}` : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {fn && (
        <p className={styles.fnHint}>
          <code>{fn.hint}</code> {fn.description}
        </p>
      )}
      <ErrorMarker text={text} issue={issue} />
      {showChips && <FormulaChips groups={groups} onInsert={(item) => insert(item)} />}
    </div>
  );
};

export default FormulaEditor;
