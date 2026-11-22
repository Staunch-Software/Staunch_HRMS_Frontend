// The attendance rule fields shared by the default policy and location overrides.
import React, { useId } from "react";
import { Card, Checkbox, DateInput, FormField, NumberInput, Select, TimeInput } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { cx } from "../../../ui/utils";
import { DAYS, MONTHS, ORDINALS, lateBlockExample } from "./attendancePolicy";
import styles from "./AttendanceSettings.module.css";

const SATURDAY_MODES = [
  { value: "HR_MONTHLY", label: "HR chooses one Saturday each month" },
  { value: "FIXED_NTH", label: "Fixed Saturdays every month" },
];
const MISSING_PUNCH = [
  { value: "PRESENT", label: "Treat as present" },
  { value: "HALF_DAY", label: "Treat as half day" },
  { value: "ABSENT", label: "Treat as absent" },
];
const MONTH_OPTIONS = MONTHS.map((m, i) => ({ value: i + 1, label: m }));
const hours = (minutes) => `${(Number(minutes) / 60).toFixed(1)} hours`;

export const NumberField = ({ label, value, onChange, hint, step = 1, min = 0 }) => (
  <FormField label={label} help={hint}>
    <NumberInput min={min} step={step} value={value} onChange={(e) => onChange(e.target.value)} />
  </FormField>
);

const PolicyFields = ({ form, setForm, showLeaveRules }) => {
  const daysLabelId = useId();
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleDay = (key) =>
    setForm((f) => ({
      ...f,
      weekday_pattern: { ...f.weekday_pattern, [key]: f.weekday_pattern[key] === "WORK" ? "OFF" : "WORK" },
    }));
  const toggleSaturday = (n) =>
    setForm((f) => ({
      ...f,
      saturdays_off: f.saturdays_off.includes(n) ? f.saturdays_off.filter((x) => x !== n) : [...f.saturdays_off, n].sort(),
    }));

  return (
    <>
      <Card title="Timings and week" subtitle="Shift timing, grace period and the working week">
        <FormGrid>
          <FormField label="Shift start">
            <TimeInput value={form.shift_start} onChange={(e) => set("shift_start")(e.target.value)} />
          </FormField>
          <FormField label="Grace until" help="Arriving after this is a late mark.">
            <TimeInput value={form.grace_until} onChange={(e) => set("grace_until")(e.target.value)} />
          </FormField>
          <NumberField label="Required minutes per day" value={form.required_minutes} onChange={set("required_minutes")}
            hint={`${hours(form.required_minutes)}; for reference only, worked hours never cause LOP`} />
          <FormField label="Effective from">
            <DateInput value={form.effective_from || ""} onChange={(e) => set("effective_from")(e.target.value)} />
          </FormField>
          <FullRow>
            <p className={styles.fieldLabel} id={daysLabelId}>Working days (click to toggle)</p>
            <div className={styles.week} role="group" aria-labelledby={daysLabelId}>
              {DAYS.map(([key, label]) => {
                const working = form.weekday_pattern[key] === "WORK";
                return (
                  <button key={key} type="button" aria-pressed={working} onClick={() => toggleDay(key)}
                    className={cx(styles.day, working ? styles.dayWork : styles.dayOff)}>
                    <span className={styles.dayName}>{label}</span>
                    <span className={styles.dayState}>{working ? "Working" : "Off"}</span>
                  </button>
                );
              })}
            </div>
          </FullRow>
          <FormField label="Saturday off"
            help={form.saturday_off_mode === "HR_MONTHLY" ? "Pick each month's Saturday on the Saturday off tab; the 2nd Saturday is assumed until then." : undefined}>
            <Select options={SATURDAY_MODES} value={form.saturday_off_mode} isSearchable={false} onChange={(v) => set("saturday_off_mode")(v)} />
          </FormField>
          {form.saturday_off_mode === "FIXED_NTH" && (
            <FullRow>
              <div className={styles.checkRow}>
                {ORDINALS.map((label, i) => (
                  <Checkbox key={label} label={`${label} Saturday`} checked={form.saturdays_off.includes(i + 1)}
                    onChange={() => toggleSaturday(i + 1)} />
                ))}
              </div>
            </FullRow>
          )}
        </FormGrid>
      </Card>

      <Card title="Late marks and permission"
        subtitle="Late = entry after the grace time, unless the morning is on approved leave or WFH, or an approved permission that day covers the delay. Lates beyond the free ones are deducted in blocks as Loss of Pay (not from the leave balance).">
        <FormGrid columns={3}>
          <NumberField label="Free late marks per month" value={form.free_lates_per_month} onChange={set("free_lates_per_month")} />
          <NumberField label="Lates per deduction block" value={form.late_block_size} min={1} onChange={set("late_block_size")}
            hint="Each started block of this many chargeable lates is one deduction, e.g. 3–5 lates = ½ day, 6–8 = 1 day." />
          <NumberField label="Deduction per block (days)" value={form.late_deduction_days} step={0.5} onChange={set("late_deduction_days")} />
          <FullRow>
            <p className={styles.inlineHint}>With these settings: {lateBlockExample(form)}</p>
          </FullRow>
          <NumberField label="Permission minutes per month" value={form.permission_monthly_minutes} onChange={set("permission_monthly_minutes")} />
          <NumberField label="Permissions per month" value={form.permission_max_per_month} onChange={set("permission_max_per_month")} />
          <NumberField label="Max minutes per permission" value={form.permission_max_minutes_each} onChange={set("permission_max_minutes_each")} />
        </FormGrid>
      </Card>

      <Card title="Permission deduction and missing punch"
        subtitle="Each approved permission is judged on its own: up to the half-day limit costs nothing, above it half a day of Loss of Pay, above the full-day limit one day. A missing IN or OUT punch follows the rule below.">
        <FormGrid columns={3}>
          <NumberField label="Half day LOP above (minutes)" value={form.permission_half_day_above_minutes}
            onChange={set("permission_half_day_above_minutes")} hint={hours(form.permission_half_day_above_minutes)} />
          <NumberField label="Full day LOP above (minutes)" value={form.permission_full_day_above_minutes}
            onChange={set("permission_full_day_above_minutes")} hint={hours(form.permission_full_day_above_minutes)} />
          <FormField label="Missing IN / OUT punch">
            <Select options={MISSING_PUNCH} value={form.missing_out_policy} isSearchable={false} onChange={(v) => set("missing_out_policy")(v)} />
          </FormField>
          <NumberField label="Wait for late device uploads (days)" value={form.late_upload_hold_days}
            onChange={set("late_upload_hold_days")}
            hint="Devices that lose internet upload punches later. A recent day with IN but no OUT shows as Awaiting device upload, with no LOP, until it is this many days old." />
          <NumberField label="Missed-punch requests: days back" value={form.regularization_max_back_days}
            onChange={set("regularization_max_back_days")}
            hint="How many past days an employee can ask to add a missing IN / OUT for. HR can still correct older days." />
          <NumberField label="Missed-punch requests per month" value={form.regularization_monthly_cap}
            onChange={set("regularization_monthly_cap")} hint="Pending and approved requests count; rejected ones do not." />
        </FormGrid>
      </Card>

      {showLeaveRules && (
        <Card title="Leave rules">
          <FormGrid>
            <NumberField label="Minimum notice for leave (days)" value={form.min_notice_days} onChange={set("min_notice_days")}
              hint="Employees cannot apply later than this or for past dates; HR can record." />
            <NumberField label="Minimum notice for WFH (days)" value={form.wfh_min_notice_days} onChange={set("wfh_min_notice_days")}
              hint="Work-from-home requests must be raised this many days ahead; HR can record past or same-day WFH." />
            <FormField label="Leave year starts in">
              <Select options={MONTH_OPTIONS} value={form.leave_year_start_month} isSearchable={false}
                onChange={(v) => set("leave_year_start_month")(Number(v))} />
            </FormField>
          </FormGrid>
        </Card>
      )}
    </>
  );
};

export default PolicyFields;
