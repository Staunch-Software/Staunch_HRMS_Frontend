import React, { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2 } from "lucide-react";
import {
  Alert,
  Button,
  DataTable,
  DateInput,
  Drawer,
  FormField,
  Grid,
  KeyValue,
  NumberInput,
  SegmentedControl,
  Skeleton,
  StatusPill,
  TextInput,
  Textarea,
  formatCurrency,
  formatDate,
  useToast,
} from "../../../../ui";
import { salaryAdvanceApiService } from "../../../../services/salaryAdvanceApiService";
import NoteConfirmModal from "./NoteConfirmModal";
import { ADVANCE_HELP, INSTALLMENT_MODES, formatMonth, installmentBody, installmentHint, toNumber } from "./advanceUtils";
import styles from "./Advances.module.css";

const toForm = (a) => ({
  amount: a.amount ?? "",
  givenOn: a.given_on || "",
  reason: a.reason || "",
  recoveryStart: a.recovery_start || "",
  mode: a.installments ? "count" : "amount",
  installment: (a.installments ? a.installments : a.installment_amount) ?? "",
  notes: a.notes || "",
});

const sourceOf = (r) => {
  if (r.payroll_run_id) {
    return (
      <Button variant="link" size="sm" to={`/app/payroll/run-payroll/${r.payroll_run_id}`}>
        Payroll run #{r.payroll_run_id}
      </Button>
    );
  }
  if (r.settlement_id) {
    return (
      <Button variant="link" size="sm" to={`/app/payroll/final-settlements/${r.settlement_id}`}>
        Final settlement #{r.settlement_id}
      </Button>
    );
  }
  return r.note ? `Manual - ${r.note}` : "Manual";
};

const AdvanceDetailDrawer = ({ advanceId, onClose, onChanged }) => {
  const toast = useToast();
  const [advance, setAdvance] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyMonth, setBusyMonth] = useState(null);
  const [action, setAction] = useState(null);
  const [acting, setActing] = useState(false);

  const apply = useCallback((data) => {
    setAdvance(data);
    setForm(toForm(data));
  }, []);

  const load = useCallback(async () => {
    setError("");
    setAdvance(null);
    try {
      apply(await salaryAdvanceApiService.get(advanceId));
    } catch (err) {
      setError(err.message || "Could not load the advance.");
    }
  }, [advanceId, apply]);

  useEffect(() => {
    if (advanceId) load();
  }, [advanceId, load]);

  const changed = (data) => {
    apply(data);
    onChanged?.();
  };

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const setInput = (key) => (e) => set(key)(e.target.value);

  const active = advance?.status === "ACTIVE";
  const nothingRecovered = Boolean(advance) && !(Number(advance.recovered) > 0);

  const save = async () => {
    if (!(toNumber(form.installment) > 0)) {
      toast.error("Enter a positive installment.", "Could not save");
      return;
    }
    setSaving(true);
    try {
      const body = {
        reason: form.reason.trim(),
        notes: form.notes.trim() || null,
        recovery_start: form.recoveryStart,
        ...installmentBody(form.mode, form.installment),
      };
      if (nothingRecovered) {
        body.amount = toNumber(form.amount);
        body.given_on = form.givenOn;
      }
      changed(await salaryAdvanceApiService.update(advance.id, body));
      toast.success("Advance updated.");
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const toggleSkip = async (row) => {
    setBusyMonth(row.month);
    try {
      changed(await salaryAdvanceApiService.setSkipMonth(advance.id, row.month, !row.skipped));
      toast.success(row.skipped ? `${formatMonth(row.month)} will be recovered.` : `${formatMonth(row.month)} skipped.`);
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not update the schedule");
    } finally {
      setBusyMonth(null);
    }
  };

  const runAction = async (note) => {
    setActing(true);
    try {
      const data =
        action === "close"
          ? await salaryAdvanceApiService.close(advance.id, note)
          : await salaryAdvanceApiService.cancel(advance.id, note);
      changed(data);
      toast.success(action === "close" ? "Advance closed." : "Advance cancelled.");
      setAction(null);
    } catch (err) {
      toast.error(err.message || "Please try again.", action === "close" ? "Could not close" : "Could not cancel");
    } finally {
      setActing(false);
    }
  };

  const scheduleColumns = [
    {
      key: "month",
      header: "Month",
      render: (r) => <span className={r.skipped ? styles.skipped : undefined}>{formatMonth(r.month)}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (r) => (r.skipped ? <span className={styles.muted}>Skipped</span> : formatCurrency(r.amount)),
    },
  ];

  const recoveryColumns = [
    { key: "month", header: "Month", render: (r) => formatMonth(r.month) },
    { key: "amount", header: "Amount", align: "right", render: (r) => formatCurrency(r.amount) },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
    { key: "source", header: "Source", render: sourceOf },
  ];

  const footer = advance && active && (
    <div className={styles.footer}>
      <Button
        variant="danger"
        iconLeft={Ban}
        onClick={() => setAction("cancel")}
        disabled={!nothingRecovered}
        title={nothingRecovered ? undefined : "Only an advance with nothing recovered can be cancelled"}
      >
        Cancel advance
      </Button>
      <div className={styles.footerEnd}>
        <Button iconLeft={CheckCircle2} onClick={() => setAction("close")}>
          Close as repaid
        </Button>
        <Button variant="primary" loading={saving} onClick={save}>
          Save changes
        </Button>
      </div>
    </div>
  );

  const hint = form ? installmentHint(advance?.outstanding, form.mode, form.installment) : "";

  return (
    <Drawer
      open={Boolean(advanceId)}
      onClose={onClose}
      size="lg"
      title={advance ? `${advance.employee_name} - advance #${advance.id}` : "Salary advance"}
      subtitle={advance ? `${advance.employee_code} · given ${formatDate(advance.given_on)}` : undefined}
      footer={footer || undefined}
    >
      {error && (
        <Alert tone="danger" title="Could not load the advance" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {!advance && !error && <Skeleton lines={8} />}
      {advance && form && (
        <div className={styles.stack}>
          <KeyValue
            columns={3}
            items={[
              { label: "Status", value: <StatusPill status={advance.status} /> },
              { label: "Amount", value: formatCurrency(advance.amount) },
              { label: "Reason", value: advance.reason },
              { label: "Recovered", value: formatCurrency(advance.recovered) },
              { label: "Of which final", value: formatCurrency(advance.recovered_final) },
              { label: "Outstanding", value: <strong>{formatCurrency(advance.outstanding)}</strong> },
              {
                label: "Installment",
                value: advance.installments
                  ? `${advance.installments} installments`
                  : `${formatCurrency(advance.installment_amount)} / month`,
              },
              { label: "Recovery starts", value: formatMonth(advance.recovery_start) },
              { label: "Next recovery", value: formatMonth(advance.next_recovery_month) },
              {
                label: "Created",
                value: [advance.created_by, formatDate(advance.created_at)].filter(Boolean).join(" · "),
              },
              advance.closed_on && { label: "Closed on", value: formatDate(advance.closed_on) },
              advance.close_note && { label: "Close note", value: advance.close_note },
            ]}
          />
          <Alert tone="info">{ADVANCE_HELP}</Alert>

          {active ? (
            <>
              <h3 className={styles.sectionTitle}>Edit</h3>
              {nothingRecovered && (
                <Grid columns={2} gap="var(--space-4)">
                  <FormField label="Amount" help="Editable until the first recovery.">
                    <NumberInput prefix="₹" min={0} value={form.amount} onChange={setInput("amount")} />
                  </FormField>
                  <FormField label="Given on">
                    <DateInput value={form.givenOn} onChange={setInput("givenOn")} />
                  </FormField>
                </Grid>
              )}
              <Grid columns={2} gap="var(--space-4)">
                <FormField label="Reason">
                  <TextInput value={form.reason} onChange={setInput("reason")} />
                </FormField>
                <FormField label="Recovery starts">
                  <TextInput type="month" value={form.recoveryStart} onChange={setInput("recoveryStart")} />
                </FormField>
              </Grid>
              <SegmentedControl
                size="sm"
                ariaLabel="Recovery plan"
                options={INSTALLMENT_MODES}
                value={form.mode}
                onChange={set("mode")}
              />
              <FormField
                label={form.mode === "count" ? "Number of installments" : "Monthly installment"}
                help={hint ? `Outstanding ${formatCurrency(advance.outstanding)}: ${hint}` : undefined}
              >
                <NumberInput
                  prefix={form.mode === "count" ? undefined : "₹"}
                  suffix={form.mode === "count" ? "months" : undefined}
                  min={0}
                  step={form.mode === "count" ? 1 : "any"}
                  value={form.installment}
                  onChange={setInput("installment")}
                />
              </FormField>
              <FormField label="Notes" optional>
                <Textarea value={form.notes} onChange={setInput("notes")} />
              </FormField>

              <h3 className={styles.sectionTitle}>Recovery schedule</h3>
              <DataTable
                dense
                columns={scheduleColumns}
                rows={advance.schedule || []}
                rowKey="month"
                caption="Projected recovery schedule"
                rowActions={(r) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={busyMonth === r.month}
                    disabled={Boolean(busyMonth)}
                    onClick={() => toggleSkip(r)}
                  >
                    {r.skipped ? "Unskip" : "Skip"}
                  </Button>
                )}
                emptyState={{ title: "Nothing left to schedule", text: "No future recovery months remain." }}
              />
            </>
          ) : (
            advance.notes && <KeyValue items={[{ label: "Notes", value: advance.notes, span: 2 }]} />
          )}

          <h3 className={styles.sectionTitle}>Recovery history</h3>
          <DataTable
            dense
            columns={recoveryColumns}
            rows={advance.recoveries || []}
            caption="Recovery history"
            emptyState={{ title: "No recoveries yet", text: "Recoveries appear here once a payroll run deducts them." }}
          />
        </div>
      )}

      <NoteConfirmModal
        open={action === "close"}
        title="Close this advance?"
        message={`The outstanding ${formatCurrency(advance?.outstanding)} is marked as repaid outside payroll, and no further recovery is taken.`}
        confirmLabel="Close advance"
        busy={acting}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      />
      <NoteConfirmModal
        open={action === "cancel"}
        title="Cancel this advance?"
        message="The advance is voided and nothing will be recovered. Use this only for an advance recorded by mistake."
        noteLabel="Reason"
        confirmLabel="Cancel advance"
        danger
        busy={acting}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      />
    </Drawer>
  );
};

export default AdvanceDetailDrawer;
