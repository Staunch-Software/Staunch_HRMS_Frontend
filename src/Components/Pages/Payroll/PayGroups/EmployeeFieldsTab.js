// Custom per-employee values the formulas read (stored in the pay profile's `extra`).
import React from "react";
import { Plus, Trash2, UserRoundPen } from "lucide-react";
import { Button, Card, EmptyState, FormField, IconButton, Select, TextInput, Toggle } from "../../../../ui";
import { FormGrid } from "../../../Shared/FormLayout";
import { issuesFor, normCode, parseIssuePath } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const TYPES = [
  { value: "number", label: "Number" },
  { value: "select", label: "Choice list" },
  { value: "text", label: "Text" },
];

const FieldEditor = ({ field, issues, onChange, onRemove }) => {
  const set = (key, value) => onChange({ ...field, [key]: value });
  const err = (name) => issues.find((e) => parseIssuePath(e.path).field === name)?.message;
  const options = Array.isArray(field.options) ? field.options : [];
  return (
    <div className={styles.fieldBlock}>
      <div className={styles.fieldBlockHead}>
        <strong>{field.label || field.code || "New field"}</strong>
        <IconButton icon={Trash2} label="Delete field" size="sm" onClick={onRemove} />
      </div>
      <FormGrid columns={3}>
        <FormField label="Code" required help="Use it in formulas, e.g. SHIFT." error={err("code")}>
          <TextInput size="sm" inputClassName={styles.mono} value={field.code || ""} onChange={(e) => set("code", normCode(e.target.value))} />
        </FormField>
        <FormField label="Label" help="Shown on the employee's salary details.">
          <TextInput size="sm" value={field.label || ""} onChange={(e) => set("label", e.target.value)} />
        </FormField>
        <FormField label="Type" error={err("type")}>
          <Select size="sm" isSearchable={false} options={TYPES} value={field.type || "number"} onChange={(v) => set("type", v || "number")} />
        </FormField>
        {field.type === "select" && (
          <FormField label="Choices" required help="Separate with commas, e.g. DAY, NIGHT." error={err("options")}>
            <TextInput
              size="sm"
              value={options.join(", ")}
              onChange={(e) => set("options", e.target.value.split(",").map((o) => o.trim()).filter((o, i, all) => o || i === all.length - 1))}
            />
          </FormField>
        )}
        <FormField label="Default" optional help="Used when the employee has no value." error={err("default")}>
          <TextInput size="sm" value={field.default ?? ""} onChange={(e) => set("default", e.target.value)} />
        </FormField>
        <FormField label="Stored as" optional help="Advanced: key in the pay profile. Blank = the code." error={err("key")}>
          <TextInput size="sm" inputClassName={styles.mono} value={field.key || ""} onChange={(e) => set("key", e.target.value)} />
        </FormField>
      </FormGrid>
      <Toggle size="sm" checked={Boolean(field.required)} onChange={(v) => set("required", v)} label="Required on every employee in this group" />
    </div>
  );
};

const EmployeeFieldsTab = ({ draft, patch, errors }) => {
  const fields = draft.employee_fields;
  const setFields = (next) => patch({ employee_fields: next });
  const add = () => setFields([...fields, { code: "", label: "", type: "number", required: false }]);

  return (
    <div className={styles.tabBody}>
      <Card
        title="Employee fields"
        subtitle="Extra values HR fills in per employee (on the Salary step), e.g. a shift or a site bonus. Formulas use them by code."
        actions={<Button size="sm" iconLeft={Plus} onClick={add}>Add field</Button>}
      >
        {fields.length === 0 ? (
          <EmptyState compact icon={UserRoundPen} title="No employee fields" text="The standard pay profile (monthly salary, day wage, skill, PF/ESI) is often enough." />
        ) : (
          <div className={styles.stack}>
            {fields.map((f, i) => (
              <FieldEditor
                key={i}
                field={f}
                issues={issuesFor(errors, "employee_fields", i)}
                onChange={(next) => setFields(fields.map((x, j) => (j === i ? next : x)))}
                onRemove={() => setFields(fields.filter((_, j) => j !== i))}
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default EmployeeFieldsTab;
