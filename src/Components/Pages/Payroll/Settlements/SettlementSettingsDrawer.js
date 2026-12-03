import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Drawer,
  FormField,
  NumberInput,
  Select,
  Skeleton,
  TextInput,
  useToast,
} from "../../../../ui";
import { finalSettlementApiService } from "../../../../services/finalSettlementApiService";
import { BASIS_OPTIONS } from "./settlementUtils";
import styles from "./Settlements.module.css";

const toForm = (s) => ({
  encashable: s.encashable_leave_codes || [],
  basis: s.encashment_basis || "BASIC_DA_26",
  basicDaCodes: (s.basic_da_codes || []).join(", "),
  noticeDays: s.default_notice_days ?? "",
  gratuityCap: s.gratuity_cap ?? "",
});

const SettlementSettingsDrawer = ({ open, onClose }) => {
  const toast = useToast();
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    setForm(null);
    setError("");
    finalSettlementApiService
      .getSettings()
      .then((s) => {
        if (!alive) return;
        setLeaveTypes(s.leave_types || []);
        setForm(toForm(s));
      })
      .catch((err) => alive && setError(err.message || "Could not load the settings."));
    return () => {
      alive = false;
    };
  }, [open]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleCode = (code, checked) =>
    setForm((f) => ({
      ...f,
      encashable: checked ? [...new Set([...f.encashable, code])] : f.encashable.filter((c) => c !== code),
    }));

  const codes = form
    ? form.basicDaCodes
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
    : [];

  const save = async (e) => {
    e.preventDefault();
    if (!codes.length) {
      setError("Enter at least one Basic + DA component code.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saved = await finalSettlementApiService.updateSettings({
        encashable_leave_codes: form.encashable,
        encashment_basis: form.basis,
        basic_da_codes: codes,
        default_notice_days: form.noticeDays === "" ? 0 : Math.round(Number(form.noticeDays)),
        gratuity_cap: form.gratuityCap === "" ? null : Number(form.gratuityCap),
      });
      setLeaveTypes(saved.leave_types || leaveTypes);
      setForm(toForm(saved));
      toast.success("Settlement settings saved.");
      onClose();
    } catch (err) {
      setError(err.message || "Could not save the settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={() => !saving && onClose()}
      title="Settlement settings"
      subtitle="Used when a settlement is calculated or recalculated."
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="settlement-settings-form" variant="primary" loading={saving} disabled={!form}>
            Save settings
          </Button>
        </>
      }
    >
      {error && <Alert tone="danger">{error}</Alert>}
      {!form && !error && <Skeleton lines={8} />}
      {form && (
        <form id="settlement-settings-form" onSubmit={save} noValidate className={styles.stack}>
          <FormField label="Encashable leave types" help="Unused balance of these leave types is paid out.">
            <div className={styles.checkList} role="group" aria-label="Encashable leave types">
              {leaveTypes.length === 0 && <span className={styles.text}>No leave types found.</span>}
              {leaveTypes.map((t) => (
                <Checkbox
                  key={t.code}
                  label={`${t.name} (${t.code})`}
                  checked={form.encashable.includes(t.code)}
                  onChange={(e) => toggleCode(t.code, e.target.checked)}
                />
              ))}
            </div>
          </FormField>
          <FormField label="Encashment day rate">
            <Select options={BASIS_OPTIONS} value={form.basis} onChange={set("basis")} isSearchable={false} />
          </FormField>
          <FormField label="Basic + DA component codes" help="Comma-separated salary component codes, e.g. BASIC, DA.">
            <TextInput value={form.basicDaCodes} onChange={(e) => set("basicDaCodes")(e.target.value)} />
          </FormField>
          <FormField label="Default notice period">
            <NumberInput suffix="days" min={0} step={1} value={form.noticeDays} onChange={(e) => set("noticeDays")(e.target.value)} />
          </FormField>
          <FormField label="Gratuity cap" help="Maximum gratuity payable.">
            <NumberInput prefix="₹" min={0} value={form.gratuityCap} onChange={(e) => set("gratuityCap")(e.target.value)} />
          </FormField>
        </form>
      )}
    </Drawer>
  );
};

export default SettlementSettingsDrawer;
