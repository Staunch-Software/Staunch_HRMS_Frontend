// src/services/taxApiService.js
//
// Per-employee income tax (TDS) declaration for a financial year, and the
// TDS projection preview a payroll run would use.

import { apiGet, apiPutJson } from "./apiClient";

const numOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

// Financial year (April-March) containing `date`, e.g. "2026-27".
export const financialYearFor = (date = new Date()) => {
  const start = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
};

const declarationToCamel = (d) => ({
  id: d.id,
  financialYear: d.financial_year,
  regimeChoice: d.regime_choice,
  oldRegimeDeductions: d.old_regime_deductions,
  previousEmployerIncome: d.previous_employer_income,
  previousEmployerTds: d.previous_employer_tds,
  openingGross: d.opening_gross,
  openingTds: d.opening_tds,
  openingThrough: d.opening_through,
});

const previewToCamel = (p) => ({
  periodEnd: p.period_end,
  financialYear: p.financial_year,
  regime: p.regime,
  grossSource: p.gross_source,
  currentMonthGross: p.current_month_gross,
  monthsRemaining: p.months_remaining,
  ytdGross: p.ytd_gross,
  ytdTds: p.ytd_tds,
  annualProjection: p.annual_projection,
  taxableIncome: p.taxable_income,
  annualTax: p.annual_tax,
  monthlyTds: p.monthly_tds,
  warning: p.warning,
});

export const taxApiService = {
  getDeclaration: async (employeeId, financialYear) =>
    declarationToCamel(await apiGet(`/employees/${employeeId}/tax-declaration/${financialYear}`)),

  saveDeclaration: async (employeeId, financialYear, declaration) =>
    declarationToCamel(
      await apiPutJson(`/employees/${employeeId}/tax-declaration/${financialYear}`, {
        regime_choice: declaration.regimeChoice || "New",
        old_regime_deductions: numOrNull(declaration.oldRegimeDeductions),
        previous_employer_income: numOrNull(declaration.previousEmployerIncome),
        previous_employer_tds: numOrNull(declaration.previousEmployerTds),
      })
    ),

  // monthlyGross is optional; without it the backend uses the latest run's gross.
  getPreview: async (employeeId, monthlyGross) => {
    const query = monthlyGross === "" || monthlyGross == null ? "" : `?monthly_gross=${Number(monthlyGross)}`;
    return previewToCamel(await apiGet(`/employees/${employeeId}/tds-preview${query}`));
  },
};
