// Add / edit a work location (used by LocationsPage).
import React from "react";
import { Alert, Button, FormField, Modal, Select, TextInput } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";

const STATE_CODES = [
  ["TN", "Tamil Nadu"], ["KA", "Karnataka"], ["KL", "Kerala"], ["AP", "Andhra Pradesh"], ["TS", "Telangana"],
  ["MH", "Maharashtra"], ["GJ", "Gujarat"], ["DL", "Delhi"], ["WB", "West Bengal"], ["UP", "Uttar Pradesh"],
  ["HR", "Haryana"], ["RJ", "Rajasthan"], ["PB", "Punjab"], ["MP", "Madhya Pradesh"], ["OR", "Odisha"],
  ["PY", "Puducherry"], ["GA", "Goa"],
];
const STATUS_OPTIONS = [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }];

const LocationFormModal = ({ editing, setEditing, formError, saving, onSave, onClose }) => {
  const set = (field) => (e) => setEditing((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <Modal
      open={Boolean(editing)}
      onClose={onClose}
      size="sm"
      title={editing?.id ? "Edit location" : "Add location"}
      subtitle="The state code drives Professional Tax."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="location-form" loading={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      {editing && (
        <form id="location-form" onSubmit={onSave} noValidate>
          <FormGrid columns={1}>
            {formError && <Alert tone="danger">{formError}</Alert>}
            <FormField label="Location name" required>
              <TextInput value={editing.name} onChange={set("name")} maxLength={150} data-autofocus />
            </FormField>
            <FormField label="State code" required help="Two-letter code, e.g. TN for Tamil Nadu.">
              <TextInput value={editing.state_code} onChange={set("state_code")} list="state-codes" maxLength={5}
                style={{ textTransform: "uppercase" }} />
            </FormField>
            <datalist id="state-codes">
              {STATE_CODES.map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </datalist>
            <FullRow>
              <FormField label="Status">
                <Select options={STATUS_OPTIONS} value={editing.status} isSearchable={false}
                  onChange={(value) => setEditing((prev) => ({ ...prev, status: value }))} />
              </FormField>
            </FullRow>
          </FormGrid>
        </form>
      )}
    </Modal>
  );
};

export default LocationFormModal;
