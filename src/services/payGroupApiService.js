// src/services/payGroupApiService.js
//
// Pay groups (formula definitions, versions, test calculator), employee pay
// profiles and the monthly payroll Excel import. Definitions and test
// results are passed through in the API's own (snake_case) shape.

import { apiGet, apiPatchJson, apiPostForm, apiPostJson, apiPutJson } from "./apiClient";

const groupToCamel = (g) => ({
  id: g.id,
  code: g.code,
  name: g.name,
  calcModel: g.calc_model,
  params: g.params || {},
  description: g.description,
  isActive: g.is_active,
  memberCount: g.member_count,
  employeesCount: g.employees_count ?? g.member_count ?? 0,
  version: g.version || 0,
  linesCount: g.lines_count || 0,
  standardDays: g.standard_days,
  attendanceSource: g.attendance_source,
  tdsEnabled: g.tds_enabled,
  netRounding: g.net_rounding,
  definition: g.definition || null,
  profileFields: g.profile_fields || [],
  skillLevels: g.skill_levels || [],
  employeeFields: g.employee_fields || [],
  createdAt: g.created_at,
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
  getFormulaReference: () => apiGet("/pay-groups/formula-reference"),
  validateDefinition: (definition) => apiPostJson("/pay-groups/validate", { definition }),
  // template: id of a group whose definition is copied; neither template nor
  // definition = the starter definition.
  createPayGroup: async ({ code, name, description, template, definition, note }) =>
    groupToCamel(
      await apiPostJson("/pay-groups", {
        code, name, description: description || null, template: template ?? null, definition, note,
      })
    ),
  // 409 when expectedVersion is stale; 400 (err.detail.errors) for an invalid definition.
  updatePayGroup: async (id, { name, description, definition, note, expectedVersion, isActive }) =>
    groupToCamel(
      await apiPutJson(`/pay-groups/${id}`, {
        name, description, definition, note, expected_version: expectedVersion, is_active: isActive,
      })
    ),
  duplicatePayGroup: async (id, { code, name, description, note }) =>
    groupToCamel(await apiPostJson(`/pay-groups/${id}/duplicate`, { code, name, description, note })),
  // 409 (err.detail.employees_count) when deactivating a group in use without force.
  setPayGroupStatus: async (id, isActive, force = false) =>
    groupToCamel(await apiPatchJson(`/pay-groups/${id}/status`, { is_active: isActive, force })),
  listVersions: (id) => apiGet(`/pay-groups/${id}/versions`),
  getVersion: (id, version) => apiGet(`/pay-groups/${id}/versions/${version}`),
  // body: { definition?, employee_id?, profile?, inputs?, month?, include_tds? }
  testPayGroup: (id, body) => apiPostJson(`/pay-groups/${id}/test`, body),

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
  UNSKILLED: "Unskilled",
  DEFAULT: "Default",
};

export const ATTENDANCE_SOURCE_LABELS = {
  BIOMETRIC: "Biometric",
  MUSTER: "Muster",
  INPUT: "Monthly input",
};
