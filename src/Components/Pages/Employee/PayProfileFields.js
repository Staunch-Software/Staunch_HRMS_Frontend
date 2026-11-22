// Pay-profile inputs for the chosen pay group: only the standard fields its
// formulas read, plus its custom employee fields (stored in `extra`).
import React from "react";
import { FormField, NumberInput, Select, TextInput } from "../../../ui";
import { SKILL_LABELS } from "../../../services/payGroupApiService";
import { PROFILE_FORM_KEYS, extraKey, extraOf } from "./payProfileForm";

const FLAG_OPTIONS = [
  { value: "", label: "Default (employee record / group)" },
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

const META = {
  monthly_salary: { label: "Monthly salary", help: "Gross monthly salary before LOP." },
  daily_wage: { label: "Day wage", help: "Paid per day worked." },
  skill_level: { label: "Skill level", help: "Picks the rates in the group's skill tables." },
  fixed_monthly_amount: { label: "Fixed monthly amount", help: "Used by this group's formulas instead of a day wage when set." },
  pf_cap: { label: "PF cap", help: "Maximum employee PF per month. Blank = the group's rule." },
  pf_applicable: { label: "PF applicable" },
  esi_applicable: { label: "ESI applicable" },
};

export const StandardProfileFields = ({ group, data, errors, required = [], onChange }) => {
  const fields = Object.keys(PROFILE_FORM_KEYS).filter((f) => group.profileFields.includes(f));
  return fields.map((field) => {
    const key = PROFILE_FORM_KEYS[field];
    const meta = META[field];
    const value = data[key] ?? "";
    let control;
    if (field === "pf_applicable" || field === "esi_applicable") {
      control = <Select isSearchable={false} options={FLAG_OPTIONS} value={value} onChange={(v) => onChange(key, v || "")} />;
    } else if (field === "skill_level" && group.skillLevels.length) {
      const options = group.skillLevels.map((k) => ({ value: k, label: SKILL_LABELS[k] || k }));
      if (value && !group.skillLevels.includes(value)) options.push({ value, label: `${value} (not in the group's tables)` });
      control = <Select isClearable options={options} value={value || null} onChange={(v) => onChange(key, v || "")} placeholder="Select skill level" />;
    } else if (field === "skill_level") {
      control = <TextInput value={value} onChange={(e) => onChange(key, e.target.value)} placeholder="e.g. Skilled" />;
    } else {
      control = (
        <NumberInput
          prefix="₹" min={0} value={value}
          onChange={(e) => onChange(key, e.target.value)}
          placeholder={field === "pf_cap" || field === "fixed_monthly_amount" ? "Optional" : undefined}
        />
      );
    }
    return (
      <FormField key={field} label={meta.label} help={meta.help} error={errors[key]} required={required.includes(key)}>
        {control}
      </FormField>
    );
  });
};

export const CustomProfileFields = ({ group, data, errors, onChange }) => {
  const values = extraOf(data);
  return (group.employeeFields || []).map((f) => {
    const key = extraKey(f);
    const value = values[key] ?? "";
    const set = (v) => onChange("payExtra", { ...values, [key]: v });
    const hasDefault = f.default !== null && f.default !== undefined && f.default !== "";
    const help = hasDefault ? `Blank = ${f.default}` : undefined;
    let control;
    if (f.type === "select") {
      control = <Select isClearable options={(f.options || []).map((o) => ({ value: o, label: o }))} value={value || null} onChange={(v) => set(v || "")} />;
    } else if (f.type === "number") {
      control = <NumberInput value={value} onChange={(e) => set(e.target.value)} placeholder={hasDefault ? String(f.default) : undefined} />;
    } else {
      control = <TextInput value={value} onChange={(e) => set(e.target.value)} placeholder={hasDefault ? String(f.default) : undefined} />;
    }
    return (
      <FormField key={key} label={f.label || f.code} required={Boolean(f.required) && !hasDefault} optional={!f.required} help={help} error={errors[`extra.${key}`]}>
        {control}
      </FormField>
    );
  });
};
