// Location overrides of the attendance policy: list, add / edit and delete.
import React, { useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button, Card, DataTable, FormField, IconButton, Select, useToast } from "../../../ui";
import { StickyActions } from "../../Shared/FormLayout";
import useConfirm from "../../Shared/useConfirm";
import { attendanceSettingsApiService as api } from "../../../services/attendanceSettingsApiService";
import PolicyFields from "./AttendancePolicyFields";
import { hhmm, locationOptions, offDaysSummary, toForm, toPayload } from "./attendancePolicy";
import styles from "./AttendanceSettings.module.css";

const COLUMNS = [
  { key: "work_location_name", header: "Location", sortable: true },
  { key: "shift_start", header: "Shift", render: (o) => `${hhmm(o.shift_start)} (grace ${hhmm(o.grace_until)})` },
  { key: "required_minutes", header: "Required", align: "right", render: (o) => `${o.required_minutes} min` },
  { key: "off_days", header: "Off days", render: (o) => offDaysSummary(o) },
];

const OverrideEditor = ({ initial, locations, onSaved, onCancel }) => {
  const [form, setForm] = useState(() => toForm(initial));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = !initial.id;

  const save = async () => {
    setError("");
    if (isNew && !form.work_location_id) return setError("Choose a location.");
    setBusy(true);
    try {
      if (isNew) await api.createOverride({ ...toPayload(form), work_location_id: Number(form.work_location_id) });
      else await api.updateOverride(initial.id, toPayload(form));
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save the override.");
      setBusy(false);
    }
  };

  return (
    <div className={styles.stack}>
      <Card
        title={isNew ? "New location override" : `Override for ${initial.work_location_name}`}
        subtitle="Timings, working days and limits for one location. Leave rules always come from the default policy."
      >
        <div className={styles.stack}>
          {error && <Alert tone="danger">{error}</Alert>}
          {isNew ? (
            <FormField label="Location" required className={styles.monthSelect}>
              <Select options={locationOptions(locations)} placeholder="Select location"
                value={form.work_location_id ? String(form.work_location_id) : null}
                onChange={(v) => setForm((f) => ({ ...f, work_location_id: v || "" }))} />
            </FormField>
          ) : (
            <p className={styles.inlineHint}>Change any rule below; everything else follows this override.</p>
          )}
        </div>
      </Card>
      <PolicyFields form={form} setForm={setForm} showLeaveRules={false} />
      <StickyActions>
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button variant="primary" onClick={save} loading={busy}>{busy ? "Saving..." : "Save override"}</Button>
      </StickyActions>
    </div>
  );
};

const AttendanceOverrides = ({ bundle, locations, onChanged }) => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [editing, setEditing] = useState(null);
  const usedLocationIds = new Set((bundle.overrides || []).map((o) => o.work_location_id));

  const remove = async (override) => {
    const ok = await confirm({
      title: "Remove override?",
      message: `Remove the override for ${override.work_location_name}? That location will use the default policy.`,
      confirmLabel: "Remove override",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteOverride(override.id);
      toast.success(`Override for ${override.work_location_name} removed.`);
      onChanged();
    } catch (err) {
      toast.error(err.message || "Could not delete the override.");
    }
  };

  if (editing) {
    return (
      <OverrideEditor
        key={editing.id || "new"}
        initial={editing}
        locations={locations.filter((l) => !usedLocationIds.has(l.id))}
        onSaved={() => {
          setEditing(null);
          toast.success("Location override saved.");
          onChanged();
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <Card
      padding="none"
      title="Location overrides"
      subtitle="Optional: a location with different timings, working days or limits. Leave rules always come from the default policy."
      actions={
        <Button variant="primary" iconLeft={Plus} disabled={locations.length === usedLocationIds.size}
          onClick={() => setEditing({ ...bundle.default, id: null, work_location_id: "" })}>
          Add override
        </Button>
      }
    >
      <DataTable
        columns={COLUMNS}
        rows={bundle.overrides || []}
        rowActions={(o) => (
          <>
            <IconButton icon={Pencil} label={`Edit override for ${o.work_location_name}`} size="sm" onClick={() => setEditing(o)} />
            <IconButton icon={Trash2} label={`Remove override for ${o.work_location_name}`} size="sm" variant="danger" onClick={() => remove(o)} />
          </>
        )}
        emptyState={{ icon: MapPin, title: "No location overrides", text: "Every location follows the default policy." }}
        caption="Location overrides"
      />
      {confirmDialog}
    </Card>
  );
};

export default AttendanceOverrides;
