import React, { useState } from "react";
import { Save } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, Card, DateInput, FormField, KeyValue, NumberInput, Textarea, formatDate, useToast } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { resignationApiService } from "../../../services/resignationApiService";

const HrNoticeTab = ({ resignation: r, onUpdated }) => {
  const toast = useToast();
  const canEdit = r.actions?.can_edit_exit_details;
  const [lastDay, setLastDay] = useState(r.confirmed_last_working_day || r.proposed_last_working_day || "");
  const [days, setDays] = useState(r.notice_period_days ?? "");
  const [start, setStart] = useState(r.notice_start_date || "");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!lastDay) return setError("Enter the confirmed last working day.");
    if (days !== "" && (!Number.isInteger(Number(days)) || Number(days) < 0 || Number(days) > 365)) {
      return setError("Notice period must be a whole number of days between 0 and 365.");
    }
    setSaving(true);
    setError("");
    try {
      const updated = await resignationApiService.hr.updateExitDetails(r.id, {
        confirmed_last_working_day: lastDay,
        notice_period_days: days === "" ? null : Number(days),
        notice_start_date: start || null,
        remarks: remarks.trim() || null,
      });
      toast.success("Notice period and last working day saved.");
      setRemarks("");
      onUpdated(updated);
    } catch (err) {
      setError(err.message || "Could not save the changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.body}>
      <Card title="Notice period & last working day">
        <div className={styles.body}>
          {!canEdit && <Alert tone="info">These details can be changed only while the exit is in progress.</Alert>}
          {error && <Alert tone="danger" onClose={() => setError("")}>{error}</Alert>}
          <KeyValue columns={3} items={[
            { label: "Resignation date", value: formatDate(r.resignation_date) },
            { label: "Proposed last working day", value: formatDate(r.proposed_last_working_day) },
            { label: "Notice ends", value: formatDate(r.notice_end_date) },
          ]} />
          <FormGrid columns={3}>
            <FormField label="Confirmed last working day" required>
              <DateInput value={lastDay} onChange={(e) => setLastDay(e.target.value)} disabled={!canEdit || saving} />
            </FormField>
            <FormField label="Notice period (days)">
              <NumberInput min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} disabled={!canEdit || saving} />
            </FormField>
            <FormField label="Notice start date">
              <DateInput value={start} onChange={(e) => setStart(e.target.value)} disabled={!canEdit || saving} />
            </FormField>
            <FullRow>
              <FormField label="Remarks" optional>
                <Textarea rows={2} maxLength={4000} value={remarks} onChange={(e) => setRemarks(e.target.value)} disabled={!canEdit || saving} />
              </FormField>
            </FullRow>
          </FormGrid>
          {canEdit && (
            <div className={styles.actions}>
              <Button variant="primary" iconLeft={Save} loading={saving} onClick={save}>Save changes</Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default HrNoticeTab;
