// src/services/payGroupApiService.js
//
// Location pay groups, employee pay profiles and the monthly payroll Excel
// import. Pay-group params are passed through as-is (their keys are data
// described by param_spec, not fields).

import { apiGet, apiPostForm, apiPostJson, apiPutJson } from "./apiClient";

const groupToCamel = (g) => ({
  id: g.id,
  code: g.code,
  name: g.name,
  calcModel: g.calc_model,
  params: g.params || {},
  paramSpec: g.param_spec || {},
  description: g.description,
  isActive: g.is_active,
  memberCount: g.member_count,
  updatedAt: g.updated_at,
});

const profileToCamel = (p) => ({
  id: p.id,
  employeeId: p.employee_id,
  payGroupId: p.pay_group_id,
  payGroupCode: p.pay_group_code,
  payGroupName: p.pay_group_name,
  calcModel: p.calc_model,
  monthlySalary: p.monthly_salary,
  dailyWage: p.daily_wage,
  skillLevel: p.skill_level,
  pfApplicable: p.pf_applicable,
  esiApplicable: p.esi_applicable,
  pfCap: p.pf_cap,
  fixedMonthlyAmount: p.fixed_monthly_amount,
  extra: p.extra || {},
  effectiveFrom: p.effective_from,
  effectiveTo: p.effective_to,
});

const numOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export const payGroupApiService = {
  listPayGroups: async () => (await apiGet("/pay-groups")).map(groupToCamel),
  getPayGroup: async (id) => groupToCamel(await apiGet(`/pay-groups/${id}`)),
  updatePayGroup: async (id, { name, description, params, isActive }) =>
    groupToCamel(
      await apiPutJson(`/pay-groups/${id}`, { name, description, params, is_active: isActive })
    ),

  // Resolves to null when the employee has no profile in force.
  getEmployeePayProfile: async (employeeId) => {
    try {
      return profileToCamel(await apiGet(`/employees/${employeeId}/pay-profile`));
    } catch (err) {
      if (/No pay profile/i.test(err.message || "")) return null;
      throw err;
    }
  },
  setEmployeePayProfile: async (employeeId, profile) =>
    profileToCamel(
      await apiPutJson(`/employees/${employeeId}/pay-profile`, {
        pay_group_id: Number(profile.payGroupId),
        effective_from: profile.effectiveFrom,
        monthly_salary: numOrNull(profile.monthlySalary),
        daily_wage: numOrNull(profile.dailyWage),
        skill_level: profile.skillLevel || null,
        pf_applicable: profile.pfApplicable ?? null,
        esi_applicable: profile.esiApplicable ?? null,
        pf_cap: numOrNull(profile.pfCap),
        fixed_monthly_amount: numOrNull(profile.fixedMonthlyAmount),
        extra: profile.extra || {},
      })
    ),

  // Raw API shapes: the preview is rendered directly.
  previewPayrollImport: async (file, period) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("period", period);
    return apiPostForm("/payroll/import/excel/preview", formData);
  },
  commitPayrollImport: async (batchId, decisions) =>
    apiPostJson("/payroll/import/excel/commit", { batch_id: batchId, decisions }),
};

export const SKILL_LABELS = {
  HIGHLY_SKILLED: "Highly Skilled",
  SKILLED: "Skilled",
  SEMI_SKILLED: "Semi-Skilled",
  DEFAULT: "Default",
};

export const CALC_MODEL_LABELS = {
  MONTHLY_SALARIED: "Monthly salaried",
  DAILY_FLAT_RATE: "Daily flat rate",
  DAILY_WAGE_STANDARD_DAYS: "Daily wage (standard days)",
  DAILY_WAGE_ATTENDANCE: "Daily wage (attendance)",
  DAILY_WAGE_BASIC_DA: "Daily wage (basic + DA)",
};

// Skill levels a group's skill tables define (excluding the DEFAULT fallback).
export const skillOptionsFor = (group) => {
  if (!group) return [];
  const keys = new Set();
  Object.entries(group.paramSpec || {}).forEach(([key, spec]) => {
    if (spec.type === "skill_table" && group.params[key]) {
      Object.keys(group.params[key]).forEach((k) => k !== "DEFAULT" && keys.add(k));
    }
  });
  const order = ["HIGHLY_SKILLED", "SKILLED", "SEMI_SKILLED"];
  return [...keys].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
};
