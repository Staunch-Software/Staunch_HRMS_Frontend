import React, { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button, Card, EmptyState, IconButton, Modal } from "../../../../ui";
import { apiDelete, apiPostJson, apiPutJson } from "../../../../services/apiClient";
import ShiftDefinitionForm from "./ShiftDefinitionForm";
import styles from "./ShiftManagement.module.css";

export const hours = s => s.start_time + " – " + s.end_time + (s.end_time < s.start_time ? " (+1 day)" : "");

export default function ShiftDefinitionList({ shifts, onSaved }) {
  const [editing, edit] = useState(null);
  const [removing, remove] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  function close() {
    if (saving) return;
    setError("");
    edit(null);
    remove(null);
  }
  async function save(values) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (removing) await apiDelete("/shifts/" + removing.id);
      else if (editing.id) await apiPutJson("/shifts/" + editing.id, values);
      else await apiPostJson("/shifts", values);
      onSaved(removing ? "Shift deleted." : "Shift saved.");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }
  return <Card title="Shifts" actions={<Button iconLeft={Plus} size="sm" onClick={() => edit({})}>Add shift</Button>}>
    {!shifts.length && <EmptyState title="No shifts yet" text="Add working hours to start scheduling." />}
    {shifts.map(shift => <div className={styles.shiftItem} key={shift.id}>
      <span className={styles.dot} style={{ background: shift.color }} />
      <div className={styles.name}><strong>{shift.name}</strong><span>{hours(shift)}</span></div>
      <IconButton size="sm" variant="ghost" icon={Pencil} label={"Edit " + shift.name} onClick={() => edit(shift)} />
      <IconButton size="sm" variant="ghost" icon={Trash2} label={"Delete " + shift.name} onClick={() => remove(shift)} />
    </div>)}
    {editing && <ShiftDefinitionForm initialData={editing} onSubmit={save} onClose={close} saving={saving} error={error} />}
    <Modal open={!!removing} onClose={close} title="Delete shift?" size="sm"
      footer={<><Button disabled={saving} onClick={close}>Cancel</Button>
        <Button loading={saving} variant="danger" onClick={() => save()}>Delete</Button></>}>
      {error && <Alert tone="danger">{error}</Alert>}
      Delete {removing?.name}? Shifts with assignments cannot be deleted.
    </Modal>
  </Card>;
}
