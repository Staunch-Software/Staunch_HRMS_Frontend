// Field lists and request building for the test calculator.
import { fieldKey } from "./definitionUtils";

export const PROFILE_FIELD_META = {
  monthly_salary: { label: "Monthly salary", type: "money", variable: "MONTHLY_SALARY" },
  daily_wage: { label: "Day wage", type: "money", variable: "DAY_WAGE" },
  skill_level: { label: "Skill level", type: "skill", variable: "SKILL" },
  pf_applicable: { label: "PF applicable", type: "flag", variable: "PF_APPLICABLE" },
  esi_applicable: { label: "ESI applicable", type: "flag", variable: "ESI_APPLICABLE" },
  pf_cap: { label: "PF cap", type: "money", variable: "PF_CAP" },
  fixed_monthly_amount: { label: "Fixed monthly amount", type: "money", variable: "FIXED_MONTHLY_AMOUNT" },
};

export const ATTENDANCE_INPUTS = [
  { code: "DAYS_PRESENT", label: "Days present", help: "Blank = standard days minus LOP" },
  { code: "LOP_DAYS", label: "LOP days" },
  { code: "PAID_LEAVE_DAYS", label: "Paid leave days" },
  { code: "OT_DAYS", label: "OT days" },
  { code: "OT_HOURS", label: "OT hours" },
];

export const FLAG_OPTIONS = [
  { value: "", label: "Default" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const blank = (v) => v === "" || v === null || v === undefined;

export const buildTestRequest = ({ definition, employeeId, month, profile, extra, fields, inputs, adHoc, useEmployeeInputs, includeTds }) => {
  const body = { definition, month, include_tds: Boolean(employeeId) && includeTds };
  if (employeeId) body.employee_id = Number(employeeId);

  const prof = {};
  Object.entries(profile).forEach(([key, value]) => {
    if (blank(value)) return;
    const type = PROFILE_FIELD_META[key]?.type;
    if (type === "flag") prof[key] = value === "yes";
    else if (type === "money") prof[key] = Number(value);
    else prof[key] = value;
  });
  const ext = {};
  fields.forEach((f) => {
    const key = fieldKey(f);
    const value = extra[key];
    if (blank(value)) return;
    ext[key] = f.type === "number" && !Number.isNaN(Number(value)) ? Number(value) : value;
  });
  if (Object.keys(ext).length) prof.extra = ext;
  if (Object.keys(prof).length || !employeeId) body.profile = prof;

  if (!(employeeId && useEmployeeInputs)) {
    const inp = {};
    Object.entries(inputs).forEach(([code, value]) => {
      if (!blank(value)) inp[code] = Number(value);
    });
    adHoc.forEach((row) => {
      if (row.code && !blank(row.amount)) inp[row.code] = Number(row.amount);
    });
    body.inputs = inp;
  }
  return body;
};
