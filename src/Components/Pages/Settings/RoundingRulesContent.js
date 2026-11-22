// Rounding Rules: defaults for new pay groups / formula lines, TDS rounding,
// attendance day rounding, and net-pay rounding across every pay group.
import React, { useCallback, useEffect, useState } from "react";
import { Layers } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, NumberInput, Page, PageHeader, RadioGroup, Select, Skeleton,
  StatusPill, useToast,
} from "../../../ui";
import { FormGrid, StickyActions } from "../../Shared/FormLayout";
import useConfirm from "../../Shared/useConfirm";
import { payslipApiService } from "../../../services/payslipApiService";
import styles from "./PayrollSettings.module.css";

export const NET_ROUNDING_OPTIONS = [
  { value: "NONE", label: "No rounding" },
  { value: "ROUND", label: "Round to nearest rupee" },
  { value: "ROUNDUP", label: "Round up to rupee" },
  { value: "ROUNDDOWN", label: "Round down to rupee" },
];
const LINE_ROUNDING_OPTIONS = [
  { value: "NONE", label: "No rounding" },
  { value: "ROUND", label: "Round (half up)" },
  { value: "ROUNDUP", label: "Round up" },
  { value: "ROUNDDOWN", label: "Round down" },
];
const TDS_OPTIONS = [
  { value: "NEAREST_RUPEE", label: "Nearest rupee", description: "Annual tax and the monthly deduction are rounded to the rupee." },
  { value: "NEAREST_10", label: "Nearest ₹10 (section 288B)", description: "Annual tax and the monthly deduction are rounded to the nearest ten rupees." },
];
const DAY_STEP_OPTIONS = [
  { value: "0.5", label: "Half day (0.5)", description: "LOP, present and paid-leave day totals in steps of 0.5." },
  { value: "0.25", label: "Quarter day (0.25)", description: "Use when late or permission deductions are set in quarter days." },
  { value: "NONE", label: "No rounding", description: "Totals are used exactly as calculated." },
];
const FIELDS = ["default_net_rounding", "default_line_rounding", "default_line_decimals", "tds_rounding", "attendance_day_step"];

const pick = (data) => Object.fromEntries(FIELDS.map((k) => [k, data[k]]));
const netLabel = (value) => NET_ROUNDING_OPTIONS.find((o) => o.value === value)?.label || value;

const RoundingRulesContent = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payslipApiService.getRounding();
      setSaved(data);
      setForm(pick(data));
    } catch (err) {
      setError(err.message || "Could not load rounding rules.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = form && saved && FIELDS.some((k) => String(form[k]) !== String(saved[k]));

  const save = async () => {
    const decimals = Number(form.default_line_decimals);
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
      toast.error("Decimals must be a whole number from 0 to 6.", "Not saved");
      return;
    }
    setSaving(true);
    try {
      const data = await payslipApiService.updateRounding({ ...form, default_line_decimals: decimals });
      setSaved(data);
      setForm(pick(data));
      toast.success("Rounding rules saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the rounding rules.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const applyToAll = async () => {
    const mode = form.default_net_rounding;
    const pending = (saved.pay_groups || []).filter((g) => g.editable && g.net_rounding !== mode);
    if (!pending.length) {
      toast.info(`Every pay group already uses "${netLabel(mode)}".`);
      return;
    }
    const ok = await confirm({
      title: `Apply "${netLabel(mode)}" to all pay groups?`,
      message: `${pending.length} pay group${pending.length === 1 ? "" : "s"} (${pending.map((g) => g.code).join(", ")}) get a new definition version with this net-pay rounding. Earlier versions and past payroll runs are not changed.`,
      confirmLabel: "Apply to all groups",
    });
    if (!ok) return;
    setApplying(true);
    try {
      const result = await payslipApiService.applyNetRounding(mode);
      toast.success(`${result.updated.length} pay group${result.updated.length === 1 ? "" : "s"} updated.`);
      await load();
    } catch (err) {
      toast.error(err.message || "Could not update the pay groups.", "Not applied");
    } finally {
      setApplying(false);
    }
  };

  const columns = [
    {
      key: "code",
      header: "Pay group",
      sortable: true,
      render: (g) => (
        <span className={styles.groupCell}>
          <span className={styles.groupCode}>{g.code}</span>
          <span className={styles.groupName}>{g.name}</span>
        </span>
      ),
    },
    { key: "definition_version", header: "Version", align: "right", render: (g) => (g.editable ? `v${g.definition_version}` : "-") },
    {
      key: "net_rounding",
      header: "Net pay rounding",
      render: (g) => (
        <Badge tone={form && g.net_rounding === form.default_net_rounding ? "success" : "neutral"} size="sm">
          {netLabel(g.net_rounding)}
        </Badge>
      ),
    },
    { key: "is_active", header: "Status", render: (g) => <StatusPill status={g.is_active ? "Active" : "Inactive"} size="sm" /> },
  ];

  if (!form) {
    return (
      <Page>
        {error ? (
          <Alert tone="danger" title="Rounding rules could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
            {error}
          </Alert>
        ) : (
          <>
            <Card><Skeleton lines={4} /></Card>
            <Card><Skeleton lines={3} /></Card>
          </>
        )}
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader subtitle="How pay, tax and attendance figures are rounded. Changes apply to calculations from now on; past runs are not recalculated." />

      <Card title="Pay groups" subtitle="Defaults for new pay groups and for lines added in the pay group builder">
        <FormGrid columns={3}>
          <FormField label="Net pay rounding" help="Used when a new pay group is created.">
            <Select options={NET_ROUNDING_OPTIONS} value={form.default_net_rounding} isSearchable={false}
              onChange={(v) => set("default_net_rounding", v || "NONE")} />
          </FormField>
          <FormField label="Line rounding" help="Default for a new formula line.">
            <Select options={LINE_ROUNDING_OPTIONS} value={form.default_line_rounding} isSearchable={false}
              onChange={(v) => set("default_line_rounding", v || "NONE")} />
          </FormField>
          <FormField label="Line decimals" help="0 = whole rupees.">
            <NumberInput min={0} max={6} step={1} value={form.default_line_decimals}
              onChange={(e) => set("default_line_decimals", e.target.value)} />
          </FormField>
        </FormGrid>
      </Card>

      <Card title="Income tax (TDS)">
        <RadioGroup variant="cards" direction="row" options={TDS_OPTIONS} value={form.tds_rounding}
          onChange={(v) => set("tds_rounding", v)} />
      </Card>

      <Card title="Attendance day totals" subtitle="Rounding of the month's LOP, present and paid-leave days sent to payroll">
        <RadioGroup variant="cards" direction="row" options={DAY_STEP_OPTIONS} value={form.attendance_day_step}
          onChange={(v) => set("attendance_day_step", v)} />
      </Card>

      <StickyActions start={dirty ? "You have unsaved changes." : "All changes saved."}>
        <Button onClick={() => setForm(pick(saved))} disabled={!dirty || saving}>Discard changes</Button>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save rounding rules</Button>
      </StickyActions>

      <Card
        padding="none"
        title="Net pay rounding by pay group"
        subtitle="Each pay group keeps its own setting. Applying creates a new definition version; history is kept."
        actions={
          <Button iconLeft={Layers} onClick={applyToAll} loading={applying}>
            Apply "{netLabel(form.default_net_rounding)}" to all groups
          </Button>
        }
      >
        <DataTable columns={columns} rows={saved.pay_groups || []} dense caption="Net pay rounding by pay group"
          emptyState={{ icon: Layers, title: "No pay groups yet" }} />
      </Card>
      {confirmDialog}
    </Page>
  );
};

export default RoundingRulesContent;
