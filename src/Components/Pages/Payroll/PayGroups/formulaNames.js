// Names a formula on line `index` may use, grouped for the chips and autocomplete.
// item: { name, insert, hint, group }

const FALLBACK_VARIABLES = [
  "MONTHLY_SALARY", "DAY_WAGE", "SKILL", "PF_APPLICABLE", "ESI_APPLICABLE", "PF_CAP", "FIXED_MONTHLY_AMOUNT",
  "DAYS_IN_MONTH", "STANDARD_DAYS", "DAYS_PRESENT", "LOP_DAYS", "PAID_DAYS", "PAID_LEAVE_DAYS", "OT_DAYS",
  "OT_HOURS", "HAS_INPUT",
].map((name) => ({ name, description: "" }));

const FALLBACK_FUNCTIONS = ["IF", "AND", "OR", "NOT", "ROUND", "ROUNDUP", "ROUNDDOWN", "CEILING", "FLOOR", "MIN", "MAX", "ABS", "MOD", "LOOKUP", "ISBLANK", "ERROR"]
  .map((name) => ({ name, signature: `${name}(...)`, description: "" }));

export const buildFormulaNames = (draft, reference, index) => {
  const earlier = (index === null || index === undefined ? draft.lines : draft.lines.slice(0, index)).filter((ln) => ln.code);
  const groups = [
    {
      id: "lines",
      label: "Lines above",
      empty: "No lines above this one. A line can only use lines placed above it.",
      items: earlier.map((ln) => ({ name: String(ln.code).toUpperCase(), insert: String(ln.code).toUpperCase(), hint: ln.name })),
    },
    {
      id: "variables",
      label: "Built-in",
      items: (reference?.variables || FALLBACK_VARIABLES).map((v) => ({ name: v.name, insert: v.name, hint: v.description })),
    },
    {
      id: "rates",
      label: "Rates & tables",
      empty: "No rates or tables yet. Add them on the Rates & tables tab.",
      items: [
        ...draft.constants.filter((c) => c.code).map((c) => ({
          name: String(c.code).toUpperCase(), insert: String(c.code).toUpperCase(), hint: `${c.label || "Rate"} = ${c.value}`,
        })),
        ...draft.lookups.filter((lk) => lk.code).map((lk) => ({
          name: String(lk.code).toUpperCase(),
          insert: `LOOKUP(${String(lk.code).toUpperCase()}, `,
          hint: `Table: ${lk.label || lk.code} (${lk.rows.length} rows)`,
        })),
      ],
    },
    {
      id: "fields",
      label: "Employee fields",
      empty: "No employee fields. Add them on the Employee fields tab.",
      items: draft.employee_fields.filter((f) => f.code).map((f) => ({
        name: String(f.code).toUpperCase(), insert: String(f.code).toUpperCase(), hint: f.label,
      })),
    },
    {
      id: "inputs",
      label: "Monthly inputs",
      items: (reference?.input_codes || []).map((c) => ({ name: c.code, insert: c.code, hint: `${c.label} (${c.kind.toLowerCase()})` })),
    },
    {
      id: "functions",
      label: "Functions",
      items: (reference?.functions || FALLBACK_FUNCTIONS).map((f) => ({
        name: f.name, insert: `${f.name}(`, hint: f.signature, description: f.description, example: f.example,
      })),
    },
  ];
  return groups;
};

export const allNames = (groups) => groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));

// Best matches for a partial word: prefix matches first, then contains.
export const suggest = (names, word, limit = 8) => {
  const w = word.toUpperCase();
  if (!w) return [];
  const prefix = names.filter((n) => n.name.startsWith(w) && n.name !== w);
  const contains = names.filter((n) => !n.name.startsWith(w) && n.name.includes(w));
  const seen = new Set();
  return [...prefix, ...contains].filter((n) => !seen.has(n.name) && seen.add(n.name)).slice(0, limit);
};

// Function whose argument list the caret is in, e.g. "ROUND(BASIC * 12%, |" -> ROUND.
export const enclosingFunction = (text, caret) => {
  let depth = 0;
  for (let i = caret - 1; i >= 0; i -= 1) {
    const ch = text[i];
    if (ch === ")") depth += 1;
    else if (ch === "(") {
      if (depth === 0) {
        const m = /([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(text.slice(0, i));
        return m ? m[1].toUpperCase() : null;
      }
      depth -= 1;
    }
  }
  return null;
};
