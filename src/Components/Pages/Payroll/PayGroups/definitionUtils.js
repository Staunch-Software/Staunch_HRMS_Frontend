// Helpers for editing a pay-group formula definition in the builder.

export const LINE_KINDS = ["EARNING", "DEDUCTION", "EMPLOYER", "INFO"];
export const KIND_LABELS = { EARNING: "Earning", DEDUCTION: "Deduction", EMPLOYER: "Employer cost", INFO: "Info" };
export const KIND_TONES = { EARNING: "success", DEDUCTION: "danger", EMPLOYER: "info", INFO: "neutral" };
export const KIND_HELP = {
  EARNING: "Adds to gross pay.",
  DEDUCTION: "Taken off gross pay (e.g. PF, ESI, PT).",
  EMPLOYER: "Employer cost: shown on the run, not deducted from the employee.",
  INFO: "Helper value other lines can use (e.g. paid days, PF wages). Hidden unless shown on payslip.",
};
export const KIND_EXAMPLES = {
  EARNING: "ROUND(MONTHLY_SALARY * PAID_DAYS / STANDARD_DAYS, 0)",
  DEDUCTION: "IF(PF_APPLICABLE, MIN(BASIC, 15000) * 12%, 0)",
  EMPLOYER: "PF_EE",
  INFO: "STANDARD_DAYS - LOP_DAYS",
};
export const ROUNDINGS = [
  { value: "NONE", label: "No rounding" },
  { value: "ROUND", label: "Round (half up)" },
  { value: "ROUNDUP", label: "Round up" },
  { value: "ROUNDDOWN", label: "Round down" },
];
export const NET_ROUNDINGS = [
  { value: "NONE", label: "No rounding" },
  { value: "ROUND", label: "Round to rupee" },
  { value: "ROUNDUP", label: "Round up to rupee" },
  { value: "ROUNDDOWN", label: "Round down to rupee" },
];
export const ATTENDANCE_SOURCES = [
  { value: "BIOMETRIC", label: "Biometric", description: "Days come from the biometric attendance log." },
  { value: "MUSTER", label: "Muster", description: "Days come from the uploaded muster roll." },
  { value: "INPUT", label: "Monthly input", description: "Days are entered as monthly inputs before the run." },
];

export const PROFILE_VARIABLES = {
  MONTHLY_SALARY: "monthly_salary",
  DAY_WAGE: "daily_wage",
  SKILL: "skill_level",
  PF_APPLICABLE: "pf_applicable",
  ESI_APPLICABLE: "esi_applicable",
  PF_CAP: "pf_cap",
  FIXED_MONTHLY_AMOUNT: "fixed_monthly_amount",
};

export const normCode = (value) => String(value || "").toUpperCase().replace(/[^A-Z0-9_]/g, "_").slice(0, 40);

// defaults: Rounding Rules settings ({ line_rounding, line_decimals }) from the formula reference.
export const blankLine = (kind = "EARNING", defaults = null) => ({
  code: "", name: "", kind, formula: "",
  rounding: kind === "INFO" ? "NONE" : defaults?.line_rounding || "ROUND",
  decimals: kind === "INFO" ? 0 : defaults?.line_decimals ?? 0,
  show_on_payslip: kind !== "INFO", statutory_tag: null, condition: "", omit_if_zero: false, description: "",
});

const SETTINGS = {
  standard_days: 30, net_rounding: "NONE", include_ad_hoc_inputs: true, tds_enabled: true,
  attendance_source: "INPUT", pf_applicable_default: false, esi_applicable_default: false,
};

// Loaded definition -> editable draft (defaults filled, lists present).
export const toDraft = (definition) => {
  const d = { ...SETTINGS, ...(definition || {}) };
  ["constants", "lookups", "employee_fields", "lines"].forEach((k) => {
    d[k] = (d[k] || []).map((item) => ({ ...item }));
  });
  d.lookups = d.lookups.map((lk) => ({ ...lk, rows: (lk.rows || []).map((r) => ({ ...r })) }));
  return d;
};

const asNumber = (value) => {
  if (typeof value === "number") return value;
  const text = String(value ?? "").trim();
  return text !== "" && !Number.isNaN(Number(text)) ? Number(text) : value;
};
const blankToNull = (value) => (value === "" || value === undefined ? null : value);

// Draft -> definition for the API: numbers parsed, empty optionals dropped.
export const cleanDefinition = (draft) => ({
  ...draft,
  standard_days: asNumber(draft.standard_days),
  constants: draft.constants.map((c) => ({ ...c, value: asNumber(c.value) })),
  lookups: draft.lookups.map((lk) => ({
    ...lk,
    default: blankToNull(asNumber(lk.default)),
    rows: lk.rows.map((r) => ({ key: r.key, value: asNumber(r.value) })),
  })),
  employee_fields: draft.employee_fields.map((f) => {
    const out = { ...f, default: blankToNull(f.type === "number" ? asNumber(f.default) : f.default) };
    if (!out.key) delete out.key;
    if (f.type !== "select") delete out.options;
    else out.options = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
    if (f.default === "" || f.default === undefined) delete out.default;
    return out;
  }),
  lines: draft.lines.map((ln) => ({
    ...ln,
    decimals: asNumber(ln.decimals === "" ? 0 : ln.decimals),
    condition: blankToNull((ln.condition || "").trim()),
    statutory_tag: blankToNull(ln.statutory_tag),
    description: blankToNull(ln.description),
  })),
});

// "lines[3].formula" -> { section: "lines", index: 3, field: "formula" }
export const parseIssuePath = (path = "") => {
  const m = /^([a-z_]+)(?:\[(\d+)\])?(?:\.([a-z_]+))?/.exec(path);
  if (!m) return { section: path, index: null, field: null };
  return { section: m[1], index: m[2] === undefined ? null : Number(m[2]), field: m[3] || null };
};

export const TAB_FOR_SECTION = { lines: "lines", constants: "rates", lookups: "rates", employee_fields: "fields" };
export const tabForIssue = (issue) => TAB_FOR_SECTION[parseIssuePath(issue.path).section] || "overview";

export const issuesFor = (issues, section, index) =>
  (issues || []).filter((e) => {
    const p = parseIssuePath(e.path);
    return p.section === section && (index === undefined || p.index === index);
  });

const stripStrings = (text) => String(text || "").replace(/"[^"]*"|'[^']*'/g, " ");

// Upper-case names used by the formulas and conditions of the draft.
export const namesUsed = (draft) => {
  const names = new Set();
  draft.lines.forEach((ln) => {
    [ln.formula, ln.condition].forEach((text) => {
      (stripStrings(text).toUpperCase().match(/[A-Z_][A-Z0-9_]*/g) || []).forEach((n) => names.add(n));
    });
  });
  return names;
};

// Pay-profile fields (API names) the draft reads, in a stable order.
export const profileFieldsUsed = (draft) => {
  const names = namesUsed(draft);
  return Object.entries(PROFILE_VARIABLES).filter(([name]) => names.has(name)).map(([, field]) => field);
};

// Row keys of lookups called as LOOKUP(TABLE, SKILL).
export const skillLevelsUsed = (draft) => {
  const tables = new Set();
  draft.lines.forEach((ln) => {
    const re = /LOOKUP\(\s*([A-Za-z0-9_]+)\s*,\s*SKILL\s*[,)]/gi;
    let m;
    while ((m = re.exec(`${ln.formula} ${ln.condition || ""}`))) tables.add(m[1].toUpperCase());
  });
  const keys = new Set();
  draft.lookups.forEach((lk) => {
    if (tables.has(String(lk.code).toUpperCase())) lk.rows.forEach((r) => r.key && keys.add(String(r.key)));
  });
  return [...keys];
};

export const fieldKey = (field) => String(field.key || field.code);

export const move = (list, index, delta) => {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};
