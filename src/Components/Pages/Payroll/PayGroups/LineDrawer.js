// Edits one line in place (the draft updates live, so validation errors show as you type).
import React, { useMemo } from "react";
import { Button, Drawer, FormField, NumberInput, Select, TextInput, Textarea, Toggle } from "../../../../ui";
import { FormGrid, FullRow } from "../../../Shared/FormLayout";
import { KIND_EXAMPLES, KIND_HELP, KIND_LABELS, LINE_KINDS, ROUNDINGS, issuesFor, normCode, parseIssuePath } from "./definitionUtils";
import { buildFormulaNames } from "./formulaNames";
import FormulaEditor from "./FormulaEditor";
import styles from "./PayGroups.module.css";

const issueText = (issue) => issue && `${issue.message}${issue.position ? ` (character ${issue.position})` : ""}`;

const LineDrawer = ({ open, index, draft, reference, errors, onChange, onClose }) => {
  const line = open ? draft.lines[index] : null;
  const groups = useMemo(() => (open ? buildFormulaNames(draft, reference, index) : []), [open, draft, reference, index]);
  if (!line) return null;

  const issues = issuesFor(errors, "lines", index);
  const fieldIssue = (field) => issues.find((e) => parseIssuePath(e.path).field === field);
  const other = issues.filter((e) => !["formula", "condition", "code", "name", "kind", "statutory_tag", "decimals", "rounding"].includes(parseIssuePath(e.path).field));
  const set = (key, value) => onChange({ ...line, [key]: value });
  const tags = (reference?.statutory_tags || []).filter((t) => t.kinds.includes(line.kind));
  const tagOptions = [{ value: "", label: "None" }, ...tags.map((t) => ({ value: t.tag, label: `${t.tag} - ${t.description}` }))];
  const example = KIND_EXAMPLES[line.kind];

  const setKind = (kind) => {
    const keepTag = tags.length && (reference?.statutory_tags || []).find((t) => t.tag === line.statutory_tag)?.kinds.includes(kind);
    onChange({ ...line, kind, statutory_tag: keepTag ? line.statutory_tag : null, show_on_payslip: kind === "INFO" ? false : line.show_on_payslip });
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={line.name || line.code || `Line ${index + 1}`}
      subtitle={`Line ${index + 1} of ${draft.lines.length} · ${KIND_LABELS[line.kind] || line.kind}`}
      footer={<Button variant="primary" onClick={onClose}>Done</Button>}
    >
      <div className={styles.stack}>
        <FormGrid>
          <FormField label="Name" required help="Shown on the payslip and the run." error={issueText(fieldIssue("name"))}>
            <TextInput data-autofocus value={line.name || ""} onChange={(e) => set("name", e.target.value)} placeholder="e.g. House rent allowance" />
          </FormField>
          <FormField label="Code" required help="Later formulas use this name, e.g. HRA." error={issueText(fieldIssue("code"))}>
            <TextInput value={line.code || ""} onChange={(e) => set("code", normCode(e.target.value))} placeholder="e.g. HRA" inputClassName={styles.mono} />
          </FormField>
          <FormField label="Kind" help={KIND_HELP[line.kind]} error={issueText(fieldIssue("kind"))}>
            <Select
              isSearchable={false} value={line.kind} onChange={(v) => v && setKind(v)}
              options={LINE_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
            />
          </FormField>
          <FormField label="Statutory tag" optional help="Tells PF/ESI/PT reports which line this is." error={issueText(fieldIssue("statutory_tag"))}>
            <Select options={tagOptions} value={line.statutory_tag || ""} onChange={(v) => set("statutory_tag", v || null)} />
          </FormField>
          <FullRow>
            <FormField
              label="Formula" required htmlFor="line-formula" error={issueText(fieldIssue("formula"))}
              help={
                <>
                  Type a name to get suggestions, or click one below. Example:{" "}
                  <button type="button" className={styles.exampleLink} onClick={() => set("formula", example)}>{example}</button>
                </>
              }
            >
              <FormulaEditor id="line-formula" describedBy="line-formula-error line-formula-help" value={line.formula} onChange={(v) => set("formula", v)} groups={groups} issue={fieldIssue("formula")} />
            </FormField>
          </FullRow>
          <FullRow>
            <FormField
              label="Only calculate when" optional htmlFor="line-condition" error={issueText(fieldIssue("condition"))}
              help="A condition such as PF_APPLICABLE or OT_HOURS > 0. When it is false the line is left out and counts as 0."
            >
              <FormulaEditor id="line-condition" describedBy="line-condition-error line-condition-help" rows={1} value={line.condition || ""} onChange={(v) => set("condition", v)} groups={groups} issue={fieldIssue("condition")} showChips={false} />
            </FormField>
          </FullRow>
          <FormField label="Rounding" error={issueText(fieldIssue("rounding"))}>
            <Select isSearchable={false} options={ROUNDINGS} value={line.rounding || "NONE"} onChange={(v) => set("rounding", v || "NONE")} />
          </FormField>
          <FormField label="Decimals" help="0 = whole rupees." error={issueText(fieldIssue("decimals"))}>
            <NumberInput min={0} max={6} step={1} value={line.decimals ?? 0} onChange={(e) => set("decimals", e.target.value === "" ? "" : Number(e.target.value))} />
          </FormField>
          <Toggle checked={Boolean(line.show_on_payslip)} onChange={(v) => set("show_on_payslip", v)} label="Show on payslip" />
          <Toggle checked={Boolean(line.omit_if_zero)} onChange={(v) => set("omit_if_zero", v)} label="Hide when zero" description="Left off the payslip when the amount is 0." />
          <FullRow>
            <FormField label="Note for HR" optional>
              <Textarea rows={2} value={line.description || ""} onChange={(e) => set("description", e.target.value)} />
            </FormField>
          </FullRow>
        </FormGrid>
        {other.map((e, i) => (
          <p key={i} className={styles.lineError}>{e.path}: {e.message}</p>
        ))}
      </div>
    </Drawer>
  );
};

export default LineDrawer;
