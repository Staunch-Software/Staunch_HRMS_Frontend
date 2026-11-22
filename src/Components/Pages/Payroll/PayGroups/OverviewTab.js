import React from "react";
import { Card, FormField, Grid, NumberInput, RadioGroup, Select, TextInput, Textarea, Toggle } from "../../../../ui";
import { FormGrid, FullRow } from "../../../Shared/FormLayout";
import { ATTENDANCE_SOURCES, NET_ROUNDINGS } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const errorAt = (errors, path) => errors.find((e) => e.path === path)?.message;

const OverviewTab = ({ draft, patch, meta, setMeta, errors }) => (
  <div className={styles.tabBody}>
    <Card title="About this pay group" subtitle="Shown wherever HR picks a pay group.">
      <FormGrid>
        <FormField label="Name" required error={meta.name.trim() ? undefined : "Name is required."}>
          <TextInput value={meta.name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} />
        </FormField>
        <FormField
          label="Standard days per month" required error={errorAt(errors, "standard_days")}
          help="Used as STANDARD_DAYS, e.g. 26 or 30. PAID_DAYS = STANDARD_DAYS - LOP_DAYS."
        >
          <NumberInput min={1} step="0.5" value={draft.standard_days ?? ""} onChange={(e) => patch({ standard_days: e.target.value })} />
        </FormField>
        <FullRow>
          <FormField label="Description" optional>
            <Textarea rows={2} value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />
          </FormField>
        </FullRow>
      </FormGrid>
    </Card>

    <Card title="Attendance" subtitle="Where days present, LOP and overtime come from for this group's payroll runs.">
      <RadioGroup
        variant="cards" direction="row" value={draft.attendance_source}
        onChange={(v) => patch({ attendance_source: v })}
        options={ATTENDANCE_SOURCES} label="Attendance source"
      />
    </Card>

    <Card title="Net pay and tax">
      <Grid min={260}>
        <FormField label="Net pay rounding" help="The difference is paid as a Round off earning." error={errorAt(errors, "net_rounding")}>
          <Select options={NET_ROUNDINGS} value={draft.net_rounding} onChange={(v) => patch({ net_rounding: v || "NONE" })} isSearchable={false} />
        </FormField>
        <div className={styles.toggleStack}>
          <Toggle
            checked={Boolean(draft.tds_enabled)} onChange={(v) => patch({ tds_enabled: v })} label="Deduct TDS"
            description="Income tax is worked out after the formulas, from the employee's tax declaration."
          />
          <Toggle
            checked={Boolean(draft.include_ad_hoc_inputs)} onChange={(v) => patch({ include_ad_hoc_inputs: v })}
            label="Pay monthly ad-hoc inputs"
            description="Other payments, advances, loans etc. entered for the month are added as their own lines."
          />
        </div>
      </Grid>
    </Card>

    <Card title="Statutory defaults" subtitle="Used when neither the employee's pay profile nor employee record says otherwise. Read as PF_APPLICABLE / ESI_APPLICABLE.">
      <Grid min={260}>
        <Toggle checked={Boolean(draft.pf_applicable_default)} onChange={(v) => patch({ pf_applicable_default: v })} label="PF applies by default" />
        <Toggle checked={Boolean(draft.esi_applicable_default)} onChange={(v) => patch({ esi_applicable_default: v })} label="ESI applies by default" />
      </Grid>
    </Card>
  </div>
);

export default OverviewTab;
