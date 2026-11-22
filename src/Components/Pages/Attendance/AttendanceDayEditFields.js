// Form body of the day-correction dialog.
import React from "react";
import styles from "./AttendanceDayEditDialog.module.css";
import { Grid } from "../../../ui/PageHeader";
import FormField from "../../../ui/FormField";
import DateInput from "../../../ui/DateInput";
import TimeInput from "../../../ui/TimeInput";
import TextInput from "../../../ui/TextInput";
import Textarea from "../../../ui/Textarea";
import Select from "../../../ui/Select";
import Button from "../../../ui/Button";
import SegmentedControl from "../../../ui/SegmentedControl";
import EmployeeSearchPicker from "./EmployeeSearchPicker";
import { HALF_OPTIONS, SOURCE_LABELS, STATUS_OPTIONS, timeOfDay } from "./attendanceDayConstants";

const KIND_OPTIONS = [
  { value: "TIMES", label: "Set in / out times" },
  { value: "STATUS", label: "Set day status" },
];
const STATUS_SELECT = STATUS_OPTIONS.map((o) => ({ value: o.value, label: `${o.value} - ${o.label}` }));

const BiometricContext = ({ row, override }) => (
  <div className={styles.context}>
    <div>
      <span className={styles.contextLabel}>Biometric</span>
      {timeOfDay(row.matrixPunchIn) || "--:--"} to {timeOfDay(row.matrixPunchOut) || "--:--"}
      <span className={styles.muted}>
        {row.punchCount ? ` (${row.punchCount} punch${row.punchCount === 1 ? "" : "es"})` : " (no punches)"}
      </span>
    </div>
    {override && (
      <div>
        <span className={styles.contextLabel}>Current correction</span>
        {SOURCE_LABELS[override.source] || override.source}
        {override.createdBy ? ` by ${override.createdBy}` : ""}
        {override.reason ? ` - ${override.reason}` : ""}
      </div>
    )}
  </div>
);

const AttendanceDayEditFields = ({ isAdd, row, override, employees, form, set, leaveAllowed }) => (
  <>
    {isAdd ? (
      <Grid columns="minmax(0, 3fr) minmax(0, 2fr)" className={styles.grid}>
        {form.employee ? (
          <FormField label="Employee" required htmlFor="day-edit-employee">
            <div className={styles.chosen} id="day-edit-employee">
              <span>{form.employee.label}</span>
              <Button variant="link" size="sm" onClick={() => set("employee")(null)}>Change</Button>
            </div>
          </FormField>
        ) : (
          <FormField label="Employee" required>
            <EmployeeSearchPicker employees={employees} onPick={set("employee")} autoFocus />
          </FormField>
        )}
        <FormField label="Date" required>
          <DateInput value={form.workDate} onChange={(e) => set("workDate")(e.target.value)} />
        </FormField>
      </Grid>
    ) : (
      <BiometricContext row={row} override={override} />
    )}

    <SegmentedControl ariaLabel="Correction type" options={KIND_OPTIONS} value={form.kind} onChange={set("kind")} />

    {form.kind === "TIMES" ? (
      <Grid columns={2} className={styles.grid}>
        <FormField label="In time">
          <TimeInput value={form.punchIn} onChange={(e) => set("punchIn")(e.target.value)} />
        </FormField>
        <FormField label="Out time" help="Leave one side blank to keep the biometric value for it.">
          <TimeInput value={form.punchOut} onChange={(e) => set("punchOut")(e.target.value)} />
        </FormField>
      </Grid>
    ) : (
      <Grid columns={leaveAllowed ? 3 : 1} className={styles.grid}>
        <FormField label="Status">
          <Select options={STATUS_SELECT} value={form.statusCode} onChange={set("statusCode")} isSearchable={false} />
        </FormField>
        {leaveAllowed && (
          <FormField label="Leave type code" optional={form.statusCode === "HD"} required={form.statusCode === "LEAVE"}
            help={form.statusCode === "HD" ? "For the other half" : undefined}>
            <TextInput maxLength={10} placeholder="e.g. CL" value={form.leaveTypeCode}
              onChange={(e) => set("leaveTypeCode")(e.target.value.toUpperCase())} />
          </FormField>
        )}
        {leaveAllowed && (
          <FormField label="Applies to">
            <Select options={HALF_OPTIONS} value={form.half} onChange={set("half")} isSearchable={false} />
          </FormField>
        )}
      </Grid>
    )}

    <FormField label="Reason" required>
      <Textarea rows={2} value={form.reason} onChange={(e) => set("reason")(e.target.value)}
        placeholder="e.g. Biometric device down, approved by manager" />
    </FormField>
  </>
);

export default AttendanceDayEditFields;
