import React, { useEffect, useState } from "react";
import { Button, DateInput, FormField, Modal, NumberInput, SegmentedControl, TextInput, Textarea } from "../../../../ui";
import { today } from "../Advances/advanceUtils";
import styles from "./Settlements.module.css";

const LINE_TYPES = [
  { value: "EARNING", label: "Earning" },
  { value: "DEDUCTION", label: "Deduction" },
];

export const AddLineModal = ({ open, busy, onSubmit, onClose }) => {
  const [form, setForm] = useState({ label: "", type: "EARNING", amount: "", notes: "" });
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ label: "", type: "EARNING", amount: "", notes: "" });
      setTried(false);
    }
  }, [open]);

  const errors = {
    label: !form.label.trim() && "Enter a label",
    amount: !(Number(form.amount) > 0) && "Enter a positive amount",
  };

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (errors.label || errors.amount) return;
    onSubmit({ label: form.label.trim(), type: form.type, amount: Number(form.amount), notes: form.notes.trim() || null });
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Add a manual line"
      subtitle="For amounts the calculation does not cover, e.g. a bonus or an asset recovery."
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="settlement-line-form" variant="primary" loading={busy}>Add line</Button>
        </>
      }
    >
      <form id="settlement-line-form" onSubmit={submit} noValidate className={styles.stack}>
        <SegmentedControl
          size="sm"
          ariaLabel="Line type"
          options={LINE_TYPES}
          value={form.type}
          onChange={(type) => setForm((f) => ({ ...f, type }))}
        />
        <FormField label="Label" required error={tried ? errors.label || undefined : undefined}>
          <TextInput data-autofocus value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
        </FormField>
        <FormField label="Amount" required error={tried ? errors.amount || undefined : undefined}>
          <NumberInput prefix="₹" min={0} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
        </FormField>
        <FormField label="Notes" optional>
          <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
        </FormField>
      </form>
    </Modal>
  );
};

export const MarkPaidModal = ({ open, busy, onSubmit, onClose }) => {
  const [paidOn, setPaidOn] = useState(today());
  const [reference, setReference] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (open) {
      setPaidOn(today());
      setReference("");
      setTried(false);
    }
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (!paidOn || !reference.trim()) return;
    onSubmit({ paid_on: paidOn, payment_reference: reference.trim() });
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="sm"
      title="Mark settlement as paid"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="settlement-paid-form" variant="primary" loading={busy}>Mark paid</Button>
        </>
      }
    >
      <form id="settlement-paid-form" onSubmit={submit} noValidate className={styles.stack}>
        <FormField label="Paid on" required error={tried && !paidOn ? "Enter the payment date" : undefined}>
          <DateInput value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
        </FormField>
        <FormField
          label="Payment reference"
          required
          help="UTR, cheque number or bank reference."
          error={tried && !reference.trim() ? "Enter the payment reference" : undefined}
        >
          <TextInput data-autofocus value={reference} onChange={(e) => setReference(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  );
};

export const ApproveModal = ({ open, busy, settlement, onConfirm, onClose }) => (
  <Modal
    open={open}
    onClose={() => !busy && onClose()}
    size="sm"
    title="Approve this settlement?"
    subtitle={settlement?.employee ? `${settlement.employee.name} (${settlement.employee.code})` : undefined}
    footer={
      <>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="primary" loading={busy} onClick={onConfirm} data-autofocus>Approve</Button>
      </>
    }
  >
    <div className={styles.stack}>
      <p className={styles.text}>Approving the settlement will:</p>
      <ul className={styles.warnings}>
        <li>set the employee's date of leaving to the last working day</li>
        <li>mark the employee Inactive</li>
        <li>disable their portal login</li>
        <li>close their open salary advances</li>
      </ul>
      <p className={styles.text}>The amounts are locked after approval.</p>
    </div>
  </Modal>
);
