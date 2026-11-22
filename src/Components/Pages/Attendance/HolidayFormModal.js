// Add / edit a holiday (used by HolidaySettings).
import React from "react";
import { Alert, Button, DateInput, FormField, Modal, Select, TextInput, Toggle } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { locationOptions } from "./attendancePolicy";

const HolidayFormModal = ({ editing, setEditing, locations, error, busy, onSave, onClose }) => (
  <Modal
    open={Boolean(editing)}
    onClose={onClose}
    title={editing?.id ? "Edit holiday" : "Add holiday"}
    footer={
      <>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="primary" onClick={onSave} loading={busy}>Save</Button>
      </>
    }
  >
    {editing && (
      <FormGrid>
        {error && (
          <FullRow>
            <Alert tone="danger">{error}</Alert>
          </FullRow>
        )}
        <FormField label="Date" required>
          <DateInput value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} data-autofocus />
        </FormField>
        <FormField label="Location">
          <Select
            options={locationOptions(locations)}
            placeholder="All locations"
            isClearable
            value={editing.work_location_id ? String(editing.work_location_id) : null}
            onChange={(v) => setEditing({ ...editing, work_location_id: v || "" })}
          />
        </FormField>
        <FullRow>
          <FormField label="Holiday name" required>
            <TextInput value={editing.name} maxLength={150} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
          </FormField>
        </FullRow>
        <FullRow>
          <Toggle checked={editing.is_active} onChange={(checked) => setEditing({ ...editing, is_active: checked })}
            label="Active" description="Inactive holidays are ignored by attendance processing." />
        </FullRow>
      </FormGrid>
    )}
  </Modal>
);

export default HolidayFormModal;
