import React, { useEffect, useState } from "react";
import { Alert, Button, FormField, Modal, Textarea } from "../../../../ui";

const SaveModal = ({ open, onClose, onSave, saving, group, validation }) => {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (open) setNote("");
  }, [open]);
  const blocked = !validation.valid;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Save pay group"
      subtitle={`${group.name} becomes version ${group.version + 1}`}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" loading={saving} disabled={blocked} onClick={() => onSave(note.trim())}>
            Save version {group.version + 1}
          </Button>
        </>
      }
    >
      {blocked ? (
        <Alert tone="danger" title="Fix the errors first">
          The definition has {validation.errors.length} error{validation.errors.length === 1 ? "" : "s"}; see the summary above the tabs.
        </Alert>
      ) : (
        <>
          {validation.warnings.length > 0 && (
            <Alert tone="warning">There {validation.warnings.length === 1 ? "is 1 warning" : `are ${validation.warnings.length} warnings`}; you can still save.</Alert>
          )}
          <FormField label="What changed?" optional help="Kept in the history, e.g. Night shift allowance raised to 3000.">
            <Textarea data-autofocus rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          {group.employeesCount > 0 && (
            <p>
              The next payroll calculation for its {group.employeesCount} employee{group.employeesCount === 1 ? "" : "s"} uses this
              version. Runs already calculated keep their figures until recalculated.
            </p>
          )}
        </>
      )}
    </Modal>
  );
};

export default SaveModal;
