// Settings > Payroll > Pay Schedule: list, add, edit and delete pay schedules.
import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import { payrollApiService, formatPaymentDay, formatAppliesTo } from "../../../services/payrollApiService";
import { Alert, Button, Card, DataTable, IconButton, Page, PageHeader, StatusPill, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import PayScheduleForm from "./PaySchedule/PayScheduleForm";
import styles from "./PaySchedule/PaySchedule.module.css";

const COLUMNS = [
  {
    key: "scheduleName",
    header: "Schedule name",
    sortable: true,
    render: (s) => <span className={styles.name}>{s.scheduleName}</span>,
  },
  { key: "payFrequency", header: "Frequency", sortable: true },
  { key: "paymentDay", header: "Payment day(s)", render: (s) => formatPaymentDay(s) },
  { key: "appliesTo", header: "Applies to", render: (s) => formatAppliesTo(s) },
  {
    key: "isActive",
    header: "Status",
    sortable: true,
    render: (s) => <StatusPill status={s.isActive ? "Active" : "Inactive"} />,
  },
];

const PaySchedulePage = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [paySchedules, setPaySchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSchedule, setCurrentSchedule] = useState(null);
  const [modalMode, setModalMode] = useState("add");
  const [saving, setSaving] = useState(false);

  const fetchSchedules = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await payrollApiService.getPaySchedules();
      setPaySchedules(data);
    } catch (err) {
      console.error("Failed to fetch pay schedules:", err);
      setError(err.message || "Could not fetch pay schedules.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleOpenAddModal = () => {
    setCurrentSchedule(null);
    setModalMode("add");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (schedule) => {
    setCurrentSchedule(schedule);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentSchedule(null);
  };

  const handleSaveSchedule = async (scheduleData) => {
    setSaving(true);
    try {
      if (modalMode === "add") await payrollApiService.addPaySchedule(scheduleData);
      else await payrollApiService.updatePaySchedule(scheduleData);
      handleCloseModal();
      toast.success(`${scheduleData.scheduleName} was ${modalMode === "add" ? "added" : "updated"}.`);
      await fetchSchedules();
    } catch (err) {
      console.error(`Failed to ${modalMode} schedule:`, err);
      toast.error(err.message || `Could not ${modalMode} schedule.`, "Could not save pay schedule");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSchedule = async (schedule) => {
    const ok = await confirm({
      title: "Delete pay schedule?",
      message: `"${schedule.scheduleName}" will be deleted permanently. This cannot be undone.`,
      confirmLabel: "Delete schedule",
      danger: true,
    });
    if (!ok) return;
    setIsLoading(true);
    try {
      await payrollApiService.deletePaySchedule(schedule.id);
      toast.success(`${schedule.scheduleName} was deleted.`);
      await fetchSchedules();
    } catch (err) {
      console.error("Failed to delete schedule:", err);
      toast.error(err.message || "Could not delete schedule.", "Delete failed");
      setIsLoading(false);
    }
  };

  const addButton = (size) => (
    <Button variant="primary" size={size} iconLeft={Plus} onClick={handleOpenAddModal}>
      Add schedule
    </Button>
  );

  return (
    <Page>
      <PageHeader title="Pay schedules" subtitle="When employees are paid and which groups each schedule covers." actions={addButton("md")} />

      {error && !isLoading && (
        <Alert tone="danger" title="Could not load pay schedules" action={<Button size="sm" onClick={fetchSchedules}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {!(error && !isLoading && paySchedules.length === 0) && (
        <Card padding="none">
          <DataTable
            columns={COLUMNS}
            rows={paySchedules}
            loading={isLoading}
            skeletonRows={4}
            caption="Pay schedules"
            onRowClick={handleOpenEditModal}
            rowActions={(s) => (
              <>
                <IconButton icon={Pencil} label={`Edit ${s.scheduleName}`} size="sm" onClick={() => handleOpenEditModal(s)} />
                <IconButton icon={Trash2} label={`Delete ${s.scheduleName}`} size="sm" onClick={() => handleDeleteSchedule(s)} />
              </>
            )}
            emptyState={{
              icon: CalendarClock,
              title: "No pay schedules yet",
              text: "Add a schedule to set when employees are paid.",
              action: addButton("sm"),
            }}
          />
        </Card>
      )}

      {isModalOpen && (
        <PayScheduleForm
          initialData={currentSchedule}
          onSave={handleSaveSchedule}
          onCancel={handleCloseModal}
          mode={modalMode}
          saving={saving}
        />
      )}
      {confirmDialog}
    </Page>
  );
};

export default PaySchedulePage;
