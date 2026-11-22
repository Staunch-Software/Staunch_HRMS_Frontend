// Manual correction of one employee-day: set in/out times or a day status
// (reason required), or revert to the biometric data. In "add" mode HR picks
// the employee and date (days with no biometric punches).
import React, { useState } from "react";
import { Undo2 } from "lucide-react";
import styles from "./AttendanceDayEditDialog.module.css";
import Modal from "../../../ui/Modal";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { formatDate } from "../../../ui/format";
import AttendanceDayEditFields from "./AttendanceDayEditFields";
import { timeOfDay as hhmm } from "./attendanceDayConstants";
import { attendanceApiService } from "../../../services/attendanceApiService";

export { STATUS_OPTIONS, SOURCE_LABELS } from "./attendanceDayConstants";

const AttendanceDayEditDialog = ({ row, employees = [], defaultDate, onClose, onSaved }) => {
  const isAdd = !row;
  const override = row?.override || null;
  const [form, setForm] = useState({
    employee: null,
    workDate: row?.workDate || defaultDate,
    kind: override?.kind || "TIMES",
    punchIn: hhmm(row?.punchIn),
    punchOut: hhmm(row?.punchOut),
    statusCode: override?.statusCode || "P",
    leaveTypeCode: override?.leaveTypeCode || "",
    half: override?.half || "FULL",
    reason: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmRevert, setConfirmRevert] = useState(false);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const employeeId = isAdd ? form.employee?.employeeId : row.employeeId;
  const leaveAllowed = form.statusCode === "LEAVE" || form.statusCode === "HD";

  const validate = () => {
    if (!employeeId) return "Choose the employee.";
    if (!form.workDate) return "Choose the date.";
    if (form.kind === "TIMES") {
      if (!form.punchIn && !form.punchOut) return "Enter an in time, an out time or both.";
      if (form.punchIn && form.punchOut && form.punchOut <= form.punchIn) return "Out time must be after in time.";
    }
    if (form.kind === "STATUS" && form.statusCode === "LEAVE" && !form.leaveTypeCode.trim()) return "Enter the leave type code.";
    if (!form.reason.trim()) return "A reason is required.";
    return "";
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const times = form.kind === "TIMES";
      await attendanceApiService.saveDayOverride(employeeId, form.workDate, {
        kind: form.kind,
        punchIn: times ? form.punchIn : null,
        punchOut: times ? form.punchOut : null,
        statusCode: times ? null : form.statusCode,
        leaveTypeCode: !times && leaveAllowed ? form.leaveTypeCode.trim().toUpperCase() : null,
        half: times ? "FULL" : form.half,
        reason: form.reason.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save the correction.");
      setBusy(false);
    }
  };

  const revert = async () => {
    setBusy(true);
    setError("");
    try {
      await attendanceApiService.revertDayOverride(row.employeeId, row.workDate);
      onSaved();
    } catch (err) {
      setError(err.message || "Could not revert the correction.");
      setConfirmRevert(false);
      setBusy(false);
    }
  };

  const close = () => !busy && onClose();
  const footer = confirmRevert ? (
    <>
      <Button onClick={() => setConfirmRevert(false)} disabled={busy}>Keep correction</Button>
      <Button variant="danger" iconLeft={Undo2} loading={busy} onClick={revert}>Yes, revert</Button>
    </>
  ) : (
    <>
      {override && (
        <Button variant="ghost" iconLeft={Undo2} className={styles.revert} onClick={() => setConfirmRevert(true)} disabled={busy}>
          Revert to biometric
        </Button>
      )}
      <Button onClick={close} disabled={busy}>Cancel</Button>
      <Button variant="primary" loading={busy} onClick={save}>{busy ? "Saving..." : "Save correction"}</Button>
    </>
  );

  return (
    <Modal
      open
      onClose={close}
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      title={isAdd ? "Add attendance day" : "Correct attendance"}
      subtitle={isAdd ? "For a day with no biometric punches" : `${row.employeeName || row.username || row.employeeCode} (${row.employeeCode}) · ${formatDate(row.workDate, "weekday")}`}
      footer={footer}
    >
      <div className={styles.body}>
        {error && <Alert tone="danger">{error}</Alert>}
        {confirmRevert && (
          <Alert tone="warning" title="Revert to biometric?">
            This removes the correction and goes back to the biometric data for this day.
          </Alert>
        )}
        <AttendanceDayEditFields
          isAdd={isAdd}
          row={row}
          override={override}
          employees={employees}
          form={form}
          set={set}
          leaveAllowed={leaveAllowed}
        />
      </div>
    </Modal>
  );
};

export default AttendanceDayEditDialog;
