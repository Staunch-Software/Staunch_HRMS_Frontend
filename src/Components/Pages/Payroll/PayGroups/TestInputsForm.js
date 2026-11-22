import React, { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, FormField, IconButton, NumberInput, SegmentedControl, Select, TextInput, Toggle } from "../../../../ui";
import { FormGrid } from "../../../Shared/FormLayout";
import { useEmployees } from "../../../../Contexts/EmployeeContext";
import { SKILL_LABELS } from "../../../../services/payGroupApiService";
import { fieldKey } from "./definitionUtils";
import { ATTENDANCE_INPUTS, FLAG_OPTIONS, PROFILE_FIELD_META } from "./testCalculator";
import styles from "./PayGroups.module.css";

const ProfileInput = ({ field, value, onChange, skillLevels }) => {
  const meta = PROFILE_FIELD_META[field];
  if (meta.type === "flag") {
    return <Select isSearchable={false} options={FLAG_OPTIONS} value={value ?? ""} onChange={(v) => onChange(v || "")} />;
  }
  if (meta.type === "skill" && skillLevels.length) {
    return (
      <Select
        isClearable options={skillLevels.map((k) => ({ value: k, label: SKILL_LABELS[k] || k }))}
        value={value || null} onChange={(v) => onChange(v || "")} placeholder="Select skill"
      />
    );
  }
  if (meta.type === "skill") return <TextInput value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  return <NumberInput prefix="₹" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
};

const TestInputsForm = ({ form, update, profileFields, skillLevels, fields, reference }) => {
  const { employees = [] } = useEmployees() || {};
  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: String(e.id), label: `${e.firstName || ""} ${e.lastName || ""}`.trim() + (e.employeeId ? ` (${e.employeeId})` : "") })),
    [employees]
  );
  const withEmployee = Boolean(form.employeeId);
  const manualInputs = !withEmployee || !form.useEmployeeInputs;
  const inputCodes = (reference?.input_codes || []).map((c) => ({ value: c.code, label: `${c.label} (${c.code})` }));
  const blankHint = withEmployee ? "Blank = the employee's pay profile" : undefined;

  return (
    <div className={styles.stack}>
      <FormGrid>
        <FormField label="Payroll month">
          <TextInput type="month" value={form.month} onChange={(e) => update({ month: e.target.value })} />
        </FormField>
        <FormField label="Employee" optional>
          <Select isClearable options={employeeOptions} value={form.employeeId || null} onChange={(v) => update({ employeeId: v || "" })} placeholder="Search employees" />
        </FormField>
      </FormGrid>

      {(profileFields.length > 0 || fields.length > 0) && (
        <fieldset className={styles.fieldset}>
          <legend>{withEmployee ? "Override pay profile (optional)" : "Pay profile"}</legend>
          <FormGrid>
            {profileFields.map((field) => (
              <FormField key={field} label={PROFILE_FIELD_META[field].label} help={blankHint}>
                <ProfileInput field={field} skillLevels={skillLevels} value={form.profile[field]} onChange={(v) => update({ profile: { ...form.profile, [field]: v } })} />
              </FormField>
            ))}
            {fields.map((f) => {
              const key = fieldKey(f);
              const set = (v) => update({ extra: { ...form.extra, [key]: v } });
              return (
                <FormField key={key} label={f.label || f.code} required={f.required && !withEmployee} help={blankHint}>
                  {f.type === "select" ? (
                    <Select isClearable options={(f.options || []).filter(Boolean).map((o) => ({ value: o, label: o }))} value={form.extra[key] || null} onChange={(v) => set(v || "")} />
                  ) : f.type === "number" ? (
                    <NumberInput value={form.extra[key] ?? ""} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <TextInput value={form.extra[key] ?? ""} onChange={(e) => set(e.target.value)} />
                  )}
                </FormField>
              );
            })}
          </FormGrid>
        </fieldset>
      )}

      <fieldset className={styles.fieldset}>
        <legend>Attendance and monthly inputs</legend>
        {withEmployee && (
          <SegmentedControl
            size="sm" ariaLabel="Inputs source" value={form.useEmployeeInputs ? "employee" : "manual"}
            onChange={(v) => update({ useEmployeeInputs: v === "employee" })}
            options={[{ value: "employee", label: "Employee's monthly input" }, { value: "manual", label: "Enter here" }]}
          />
        )}
        {manualInputs && (
          <>
            <FormGrid>
              {ATTENDANCE_INPUTS.map((inp) => (
                <FormField key={inp.code} label={inp.label} help={inp.help}>
                  <NumberInput min={0} value={form.inputs[inp.code] ?? ""} onChange={(e) => update({ inputs: { ...form.inputs, [inp.code]: e.target.value } })} />
                </FormField>
              ))}
            </FormGrid>
            {form.adHoc.map((row, i) => {
              const setRow = (changes) => update({ adHoc: form.adHoc.map((r, j) => (j === i ? { ...r, ...changes } : r)) });
              return (
                <div key={i} className={styles.adHocRow}>
                  <Select size="sm" options={inputCodes} value={row.code || null} onChange={(v) => setRow({ code: v || "" })} placeholder="Input" aria-label="Input code" />
                  <NumberInput size="sm" prefix="₹" value={row.amount} onChange={(e) => setRow({ amount: e.target.value })} aria-label="Amount" />
                  <IconButton icon={Trash2} label="Remove input" size="sm" onClick={() => update({ adHoc: form.adHoc.filter((_, j) => j !== i) })} />
                </div>
              );
            })}
            <Button size="sm" variant="ghost" iconLeft={Plus} onClick={() => update({ adHoc: [...form.adHoc, { code: "", amount: "" }] })}>
              Add other payment / deduction
            </Button>
          </>
        )}
      </fieldset>

      {withEmployee && (
        <Toggle checked={form.includeTds} onChange={(v) => update({ includeTds: v })} label="Include TDS" description="From the employee's tax declaration, when the group deducts TDS." />
      )}
    </div>
  );
};

export default TestInputsForm;
