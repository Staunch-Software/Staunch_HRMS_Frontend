// AddLeaveTypePage.js - add or edit a leave type (/app/settings/leave/leave-types/add, /:id/edit)
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Card, FormField, NumberInput, Page, PageHeader, Select, Skeleton, TextInput, Toggle, useToast } from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { useLeaveTypes } from "../../../Contexts/LeaveTypesContext";
import {
  CREDIT_MODES,
  CUTOFF_ERROR,
  EMPTY,
  ENTITLEMENT_ERROR,
  FLAGS,
  REQUIRED_ERROR,
  TIERED,
  TIERED_HIDDEN_FLAGS,
  TIERS_ERROR,
  tiersToPayload,
  toForm,
} from "./leaveTypeForm";
import ServiceTiersCard from "./ServiceTiersCard";
import styles from "./LeaveTypes.module.css";

const FIELD_ERRORS = [REQUIRED_ERROR, ENTITLEMENT_ERROR, TIERS_ERROR, CUTOFF_ERROR];

const LIST_PATH = "/app/settings/leave/leave-types";

const AddLeaveTypePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { id } = useParams();
  const editing = Boolean(id);
  const { leaveTypes, loading, addLeaveType, updateLeaveType } = useLeaveTypes();
  const [form, setForm] = useState(EMPTY);
  const [loaded, setLoaded] = useState(!editing);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing || loaded || loading) return;
    const existing = leaveTypes.find((t) => String(t.id) === String(id));
    if (existing) {
      setForm(toForm(existing));
      setLoaded(true);
    } else {
      setError("Leave type not found.");
    }
  }, [editing, loaded, loading, leaveTypes, id]);

  const setValue = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const set = (key) => (e) => setValue(key, e.target.value);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.code.trim() || !form.name.trim()) return setError(REQUIRED_ERROR);
    const entitlement = Number(form.annual_entitlement || 0);
    if (Number.isNaN(entitlement) || entitlement < 0) return setError(ENTITLEMENT_ERROR);
    const tiered = form.credit_mode === TIERED;
    const tiers = tiered ? tiersToPayload(form.service_tiers) : null;
    if (tiered && !tiers) return setError(TIERS_ERROR);
    const cutoff = Number(form.joining_cutoff_day);
    if (!Number.isInteger(cutoff) || cutoff < 1 || cutoff > 31) return setError(CUTOFF_ERROR);
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      annual_entitlement: entitlement,
      carry_forward: tiered ? false : form.carry_forward,
      carry_forward_limit:
        !tiered && form.carry_forward && form.carry_forward_limit !== "" ? Number(form.carry_forward_limit) : null,
      service_tiers: tiers,
      joining_cutoff_day: cutoff,
      sort_order: Number(form.sort_order || 0),
    };
    delete payload.id;
    delete payload.created_at;
    delete payload.updated_at;
    setBusy(true);
    try {
      if (editing) await updateLeaveType(id, payload);
      else await addLeaveType(payload);
      toast.success(`Leave type ${payload.code} saved.`);
      navigate(LIST_PATH);
    } catch (err) {
      setError(err.message || "Could not save the leave type.");
      setBusy(false);
    }
  };

  const requiredMissing = error === REQUIRED_ERROR;
  const generalError = error && !FIELD_ERRORS.includes(error) ? error : "";
  const tiered = form.credit_mode === TIERED;
  const flags = tiered ? FLAGS.filter((flag) => !TIERED_HIDDEN_FLAGS.includes(flag.key)) : FLAGS;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Leave Types", to: LIST_PATH }, { label: editing ? "Edit leave type" : "Add leave type" }]}
        title={editing ? `Edit leave type${form.code ? ` ${form.code}` : ""}` : "Add leave type"}
        subtitle="The company policy does not state annual counts; enter the entitlement HR has agreed for this type."
      />
      {generalError && <Alert tone="danger">{generalError}</Alert>}
      {editing && !loaded && !error ? (
        <Card><Skeleton lines={6} /></Card>
      ) : (
        <form onSubmit={submit} noValidate className={styles.form}>
          <Card title="Basics">
            <FormGrid columns={3}>
              <FormField label="Code" required error={requiredMissing && !form.code.trim() ? "Enter a short code." : undefined}>
                <TextInput value={form.code} onChange={set("code")} maxLength={10} placeholder="e.g. CL" className={styles.upper} />
              </FormField>
              <FormField label="Name" required error={requiredMissing && !form.name.trim() ? "Enter the leave type name." : undefined}>
                <TextInput value={form.name} onChange={set("name")} maxLength={100} placeholder="e.g. Casual Leave" />
              </FormField>
              <FormField label="Display order" help="Lower numbers are listed first.">
                <NumberInput value={form.sort_order} onChange={set("sort_order")} />
              </FormField>
              <FullRow>
                <FormField label="Description" optional>
                  <TextInput value={form.description} onChange={set("description")} maxLength={500} />
                </FormField>
              </FullRow>
            </FormGrid>
          </Card>

          <Card title="Entitlement" subtitle={form.is_paid ? undefined : "Unpaid leave has no entitlement or credit."}>
            <FormGrid columns={3}>
              <FormField label="Annual entitlement (days)" error={error === ENTITLEMENT_ERROR ? error : undefined}
                help={tiered ? "Not used: the service tiers below set the monthly credit." : undefined}>
                <NumberInput min="0" step="0.5" value={form.annual_entitlement} onChange={set("annual_entitlement")}
                  disabled={!form.is_paid || tiered} />
              </FormField>
              <FormField label="Credit mode">
                <Select options={CREDIT_MODES} value={form.credit_mode} isSearchable={false} isDisabled={!form.is_paid}
                  onChange={(v) => setValue("credit_mode", v)} />
              </FormField>
              {!tiered && form.carry_forward && (
                <FormField label="Carry forward limit (days)" help="Blank = no limit">
                  <NumberInput min="0" step="0.5" value={form.carry_forward_limit} onChange={set("carry_forward_limit")} placeholder="No limit" />
                </FormField>
              )}
            </FormGrid>
          </Card>

          {tiered && form.is_paid && (
            <ServiceTiersCard
              tiers={form.service_tiers}
              cutoffDay={form.joining_cutoff_day}
              error={error}
              onTiersChange={(rows) => setValue("service_tiers", rows)}
              onCutoffChange={(value) => setValue("joining_cutoff_day", value)}
            />
          )}

          <Card title="Rules" subtitle="Applied when employees apply and when HR approves.">
            <div className={styles.rules}>
              {flags.map((flag) => (
                <Toggle key={flag.key} checked={!!form[flag.key]} onChange={(checked) => setValue(flag.key, checked)}
                  label={flag.label} description={flag.hint} />
              ))}
            </div>
          </Card>

          <StickyActions>
            <Button onClick={() => navigate(LIST_PATH)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>{busy ? "Saving..." : "Save"}</Button>
          </StickyActions>
        </form>
      )}
    </Page>
  );
};

export default AddLeaveTypePage;
