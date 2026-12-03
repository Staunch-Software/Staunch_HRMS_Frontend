import React, { useEffect, useState } from "react";
import { DateInput, FormField, Grid, NumberInput, Textarea, TextInput, Toggle } from "../../../../ui";
import styles from "./Settlements.module.css";

const SettlementInputsForm = ({ form, onChange, disabled, errors = {} }) => {
  const set = (key) => (value) => onChange({ ...form, [key]: value });
  const setInput = (key) => (e) => set(key)(e.target.value);
  const hasOverride = form.basicDaOverride !== "" || form.grossOverride !== "";
  const [advancedOpen, setAdvancedOpen] = useState(hasOverride);

  useEffect(() => {
    if (hasOverride) setAdvancedOpen(true);
  }, [hasOverride]);

  return (
    <div className={styles.stack}>
      <Grid min={200} gap="var(--space-4)">
        <FormField label="Resignation date" optional>
          <DateInput value={form.resignationDate} onChange={setInput("resignationDate")} disabled={disabled} />
        </FormField>
        <FormField label="Last working day" required error={errors.lastWorkingDay}>
          <DateInput value={form.lastWorkingDay} onChange={setInput("lastWorkingDay")} disabled={disabled} />
        </FormField>
        <FormField label="Notice period" help="Required notice; any shortfall is recovered unless waived.">
          <NumberInput
            suffix="days"
            min={0}
            step={1}
            value={form.noticePeriodDays}
            onChange={setInput("noticePeriodDays")}
            disabled={disabled}
          />
        </FormField>
        <FormField label="LOP days in the last month" optional help="Used only when attendance for that month is not processed.">
          <NumberInput suffix="days" min={0} value={form.lopDays} onChange={setInput("lopDays")} disabled={disabled} />
        </FormField>
      </Grid>

      <Toggle
        checked={form.waived}
        onChange={set("waived")}
        disabled={disabled}
        label="Waive notice-period recovery"
        description="No deduction for a notice shortfall."
      />
      {form.waived && (
        <FormField label="Waiver reason" required error={errors.waiverReason}>
          <TextInput value={form.waiverReason} onChange={setInput("waiverReason")} disabled={disabled} />
        </FormField>
      )}

      <details className={styles.disclosure} open={advancedOpen} onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}>
        <summary>Advanced: salary basis overrides</summary>
        <Grid min={200} gap="var(--space-4)">
          <FormField label="Monthly Basic + DA" optional help="Overrides the salary structure for encashment and gratuity.">
            <NumberInput prefix="₹" min={0} value={form.basicDaOverride} onChange={setInput("basicDaOverride")} disabled={disabled} />
          </FormField>
          <FormField label="Monthly gross" optional help="Overrides the gross used for the last salary and notice pay.">
            <NumberInput prefix="₹" min={0} value={form.grossOverride} onChange={setInput("grossOverride")} disabled={disabled} />
          </FormField>
        </Grid>
      </details>

      <FormField label="Remarks" optional>
        <Textarea value={form.remarks} onChange={setInput("remarks")} disabled={disabled} />
      </FormField>
    </div>
  );
};

export default SettlementInputsForm;
