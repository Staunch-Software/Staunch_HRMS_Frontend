// HR balance adjustment (+ credit / - deduct) with the employee's ledger for the year.
import React, { useEffect, useState } from "react";
import styles from "./LeaveRequests.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import FormField from "../../../ui/FormField";
import Select from "../../../ui/Select";
import NumberInput from "../../../ui/NumberInput";
import TextInput from "../../../ui/TextInput";
import DataTable from "../../../ui/DataTable";
import RadioGroup from "../../../ui/RadioGroup";
import { Grid } from "../../../ui/PageHeader";
import { humanize } from "../../../ui/format";
import { formatDate, formatDays, leaveApiService } from "../../../services/leaveApiService";

const LEDGER_COLUMNS = [
  { key: "created_at", header: "Date", render: (e) => formatDate(e.created_at) },
  { key: "leave_type_code", header: "Type" },
  { key: "entry_type", header: "Entry", render: (e) => humanize(e.entry_type) },
  { key: "days", header: "Days", align: "right", render: (e) => formatDays(e.days) },
  { key: "note", header: "Note" },
];

const ENTRY_OPTIONS = [
  { value: "ADJUSTMENT", label: "Adjustment", description: "Credit or deduct days for this year" },
  { value: "CARRY_FORWARD", label: "Opening carry forward", description: "Balance brought forward from last year" },
];

const AdjustBalanceModal = ({ row, year, onClose, onSaved }) => {
  const [entryType, setEntryType] = useState("ADJUSTMENT");
  const [leaveTypeId, setLeaveTypeId] = useState(row.balances[0]?.leave_type_id || "");
  const [days, setDays] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ledger, setLedger] = useState([]);

  useEffect(() => {
    leaveApiService.hr.ledger(row.employee_id, year).then(setLedger).catch(() => {});
  }, [row.employee_id, year]);

  const save = async () => {
    const value = Number(days);
    if (!leaveTypeId) return setError("Choose a leave type.");
    if (!days || Number.isNaN(value) || value === 0) return setError("Enter a non-zero number of days (negative to deduct).");
    if (!note.trim()) return setError("A note is required for every adjustment.");
    setBusy(true);
    setError("");
    try {
      await leaveApiService.hr.adjustBalance({
        employee_id: row.employee_id,
        leave_type_id: Number(leaveTypeId),
        year,
        days: value,
        note: note.trim(),
        entry_type: entryType,
      });
      onSaved();
    } catch (err) {
      setError(err.message || "Could not adjust the balance.");
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="lg"
      onClose={() => !busy && onClose()}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      title="Adjust balance"
      subtitle={`${row.employee_code} ${row.employee_name} · ${year}`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Close</Button>
          <Button variant="primary" loading={busy} onClick={save}>
            {busy ? "Saving..." : entryType === "CARRY_FORWARD" ? "Save carry forward" : "Save adjustment"}
          </Button>
        </>
      }
    >
      <div className={styles.modalBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        <RadioGroup label="Entry" direction="row" variant="cards" value={entryType} onChange={setEntryType}
          options={ENTRY_OPTIONS} />
        <Grid columns={2}>
          <FormField label="Leave type" required>
            <Select isSearchable={false} value={leaveTypeId} onChange={(v) => setLeaveTypeId(v ?? "")}
              options={row.balances.map((b) => ({
                value: b.leave_type_id,
                label: `${b.leave_type_code} (balance ${formatDays(b.balance)}, carry forward ${formatDays(b.carried_forward)})`,
              }))} />
          </FormField>
          <FormField label="Days" required
            help={entryType === "CARRY_FORWARD" ? "Days carried forward (negative to correct an earlier entry)" : "Positive to credit, negative to deduct"}>
            <NumberInput step="0.5" value={days} onChange={(e) => setDays(e.target.value)} />
          </FormField>
        </Grid>
        <FormField label="Note" required>
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </FormField>
        {ledger.length > 0 && (
          <div>
            <h3 className={styles.sectionTitle}>Ledger {year}</h3>
            <div className={styles.frame}>
              <DataTable columns={LEDGER_COLUMNS} rows={ledger} dense maxHeight={280} caption={`Leave ledger ${year}`} />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AdjustBalanceModal;
