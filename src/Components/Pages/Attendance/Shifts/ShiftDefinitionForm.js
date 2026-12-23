import React from "react";
import { Alert, Button, Modal } from "../../../../ui";
import styles from "./ShiftManagement.module.css";

export default function ShiftDefinitionForm({ initialData, onSubmit, onClose, saving, error }) {
  return <Modal open title={initialData.id ? "Edit shift" : "Add shift"} onClose={onClose} size="sm"
    footer={<><Button disabled={saving} onClick={onClose}>Cancel</Button>
      <Button variant="primary" loading={saving} type="submit" form="shift-form">Save shift</Button></>}>
    <form id="shift-form" className={styles.form} onSubmit={event => {
      event.preventDefault();
      onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
    }}>
      {error && <Alert tone="danger">{error}</Alert>}
      <label>Shift name<input name="name" maxLength={80} defaultValue={initialData.name} required /></label>
      <label>Start time<input type="time" name="start_time" defaultValue={initialData.start_time} required /></label>
      <label>End time<input type="time" name="end_time" defaultValue={initialData.end_time} required /></label>
      <label>Colour<input type="color" name="color" defaultValue={initialData.color || "#5568da"} /></label>
    </form>
  </Modal>;
}
