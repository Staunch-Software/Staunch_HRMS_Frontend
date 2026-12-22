// Wizard form keys <-> employee pay profile (PUT /employees/{id}/pay-profile).
// A group's profileFields (e.g. ["daily_wage", "skill_level"]) decide which
// standard fields are shown and sent; its employeeFields go into `extra`.

export const PAY_PROFILE_FIELDS = [
  "payGroupId", "payMonthlySalary", "payDailyWage", "paySkillLevel", "payPfApplicable", "payEsiApplicable",
  "payPfCap", "payFixedMonthlyAmount", "payExtra", "payEffectiveFrom",
];

// profile field (API) -> wizard form key, in display order.
export const PROFILE_FORM_KEYS = {
  monthly_salary: "payMonthlySalary",
  daily_wage: "payDailyWage",
  skill_level: "paySkillLevel",
  fixed_monthly_amount: "payFixedMonthlyAmount",
  pf_cap: "payPfCap",
  pf_applicable: "payPfApplicable",
  esi_applicable: "payEsiApplicable",
};

export const skillKey = (value) =>
  value ? String(value).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") : "";

const flagToForm = (value) => (value === true ? "Yes" : value === false ? "No" : "");
const formToFlag = (value) => (value === "Yes" ? true : value === "No" ? false : null);
const str = (value) => (value === null || value === undefined ? "" : String(value));

export const extraKey = (field) => String(field.key || field.code);
export const extraOf = (data) => (data.payExtra && typeof data.payExtra === "object" ? data.payExtra : {});

// API pay profile -> flat wizard form keys.
export const payProfileToForm = (profile) => ({
  payGroupId: profile ? String(profile.payGroupId) : "",
  payMonthlySalary: str(profile?.monthlySalary),
  payDailyWage: str(profile?.dailyWage),
  paySkillLevel: skillKey(profile?.skillLevel),
  payPfApplicable: flagToForm(profile?.pfApplicable),
  payEsiApplicable: flagToForm(profile?.esiApplicable),
  payPfCap: str(profile?.pfCap),
  payFixedMonthlyAmount: str(profile?.fixedMonthlyAmount),
  payExtra: profile ? Object.fromEntries(Object.entries(profile.extra || {}).map(([k, v]) => [k, str(v)])) : "",
  payEffectiveFrom: str(profile?.effectiveFrom),
});

// Wizard form -> payload for payGroupApiService.setEmployeePayProfile. With a
// group object only the fields its formulas read are sent.
export const formToPayProfile = (data, group) => {
  const used = group && typeof group === "object" ? group.profileFields : null;
  const pick = (field) => (!used || used.includes(field) ? data[PROFILE_FORM_KEYS[field]] ?? "" : "");
  const values = extraOf(data);
  let extra = values;
  if (group && typeof group === "object") {
    extra = {};
    (group.employeeFields || []).forEach((f) => {
      const key = extraKey(f);
      const value = values[key];
      if (value === "" || value === undefined || value === null) return;
      extra[key] = f.type === "number" && !Number.isNaN(Number(value)) ? Number(value) : value;
    });
  }
  return {
    payGroupId: data.payGroupId,
    effectiveFrom: data.payEffectiveFrom,
    monthlySalary: pick("monthly_salary"),
    dailyWage: pick("daily_wage"),
    skillLevel: pick("skill_level") || null,
    pfApplicable: formToFlag(pick("pf_applicable")),
    esiApplicable: formToFlag(pick("esi_applicable")),
    pfCap: pick("pf_cap"),
    fixedMonthlyAmount: pick("fixed_monthly_amount"),
    extra,
  };
};

// Wizard form -> `profile` for POST /pay-groups/{id}/test (API field names).
export const formToTestProfile = (data, group) => {
  const p = formToPayProfile(data, group);
  const num = (v) => (v === "" || v === null || v === undefined ? undefined : Number(v));
  const out = {
    monthly_salary: num(p.monthlySalary), daily_wage: num(p.dailyWage), skill_level: p.skillLevel || undefined,
    pf_applicable: p.pfApplicable ?? undefined, esi_applicable: p.esiApplicable ?? undefined,
    pf_cap: num(p.pfCap), fixed_monthly_amount: num(p.fixedMonthlyAmount), extra: p.extra,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
};
