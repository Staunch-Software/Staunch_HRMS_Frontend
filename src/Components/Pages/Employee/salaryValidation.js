// Client-side checks of the Salary step (the backend re-checks on save).
import { extraKey, extraOf } from "./payProfileForm";

const NUMBER_KEYS = ["payMonthlySalary", "payDailyWage", "payPfCap", "payFixedMonthlyAmount"];
const blank = (v) => v === "" || v === null || v === undefined;
const isNumber = (v) => /^\d*\.?\d+$/.test(String(v).trim());

// Form keys shown as required for a group: its main pay basis.
export const requiredProfileKeys = (group) => {
  if (!group) return [];
  const f = group.profileFields || [];
  const keys = [];
  if (f.includes("monthly_salary") && !f.includes("daily_wage")) keys.push("payMonthlySalary");
  if (f.includes("daily_wage") && !f.includes("monthly_salary") && !f.includes("fixed_monthly_amount")) keys.push("payDailyWage");
  if (f.includes("skill_level") && (group.skillLevels || []).length && !f.includes("fixed_monthly_amount")) keys.push("paySkillLevel");
  return keys;
};

// { formKey | "extra.<key>": message }
export const validatePayProfile = (data, group) => {
  const errors = {};
  if (!group) {
    if (!blank(data.basicSalary) && !isNumber(data.basicSalary)) errors.basicSalary = "Enter the basic salary as a number.";
    return errors;
  }
  if (!data.payEffectiveFrom) errors.payEffectiveFrom = "Effective from is required.";
  NUMBER_KEYS.forEach((key) => {
    if (!blank(data[key]) && !isNumber(data[key])) errors[key] = "Enter a number.";
  });
  requiredProfileKeys(group).forEach((key) => {
    if (blank(data[key]) && !errors[key]) errors[key] = "Required for this pay group.";
  });
  if ((group.profileFields || []).includes("daily_wage") && (group.profileFields || []).includes("fixed_monthly_amount")
      && blank(data.payDailyWage) && blank(data.payFixedMonthlyAmount)) {
    errors.payDailyWage = "Enter a day wage or a fixed monthly amount.";
  }
  const values = extraOf(data);
  (group.employeeFields || []).forEach((f) => {
    const key = extraKey(f);
    const value = values[key];
    const hasDefault = !blank(f.default);
    if (blank(value)) {
      if (f.required && !hasDefault) errors[`extra.${key}`] = `${f.label || f.code} is required.`;
    } else if (f.type === "number" && !isNumber(value) && !/^-\d*\.?\d+$/.test(String(value).trim())) {
      errors[`extra.${key}`] = "Enter a number.";
    } else if (f.type === "select" && !(f.options || []).includes(value)) {
      errors[`extra.${key}`] = `Choose one of ${(f.options || []).join(", ")}.`;
    }
  });
  return errors;
};
