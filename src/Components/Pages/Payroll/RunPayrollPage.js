import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileSpreadsheet, Plus } from "lucide-react";
import { Alert, Button, Page, PageHeader, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import { payrollApiService } from "../../../services/payrollApiService";
import { payGroupApiService } from "../../../services/payGroupApiService";
import PayrollExcelImportModal from "./PayrollExcelImportModal";
import RunListStats from "./RunList/RunListStats";
import RunsTable from "./RunList/RunsTable";
import CreateRunModal from "./RunList/CreateRunModal";

const RunPayrollPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [runs, setRuns] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [payGroups, setPayGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [runList, scheduleList, groupList] = await Promise.all([
        payrollRunApiService.listPayrollRuns(),
        payrollApiService.getPaySchedules(),
        payGroupApiService.listPayGroups().catch(() => []),
      ]);
      setRuns(runList);
      setSchedules(scheduleList);
      setPayGroups(groupList);
    } catch (err) {
      setError(err.message || "Failed to load payroll runs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const deleteRun = async (run) => {
    const ok = await confirm({
      title: `Delete payroll run #${run.id}?`,
      message:
        run.status === "Approved"
          ? "This run is approved. Its calculated pay and any bank file generated for it will be removed. This cannot be undone."
          : "Its calculated pay lines will be removed. Variable inputs and attendance stay. This cannot be undone.",
      confirmLabel: "Delete run",
      danger: true,
    });
    if (!ok) return;
    try {
      await payrollRunApiService.deleteRun(run.id);
      toast.success(`Run #${run.id} deleted.`);
      load();
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not delete");
    }
  };

  const scheduleName = useCallback(
    (id) => schedules.find((s) => s.id === id)?.scheduleName || "Unknown",
    [schedules]
  );
  const groupLabel = useCallback(
    (id) => {
      if (id === null || id === undefined) return "All (salary components)";
      return payGroups.find((g) => g.id === id)?.code || `#${id}`;
    },
    [payGroups]
  );

  const handleCreated = async (created) => {
    setIsModalOpen(false);
    await load();
    navigate(`/app/payroll/run-payroll/${created.id}`);
  };

  return (
    <Page>
      <PageHeader
        subtitle="Create payroll runs per pay schedule, or import a monthly payroll workbook."
        actions={
          <>
            <Button iconLeft={FileSpreadsheet} onClick={() => setIsImportOpen(true)}>
              Import payroll Excel
            </Button>
            <Button variant="primary" iconLeft={Plus} onClick={() => setIsModalOpen(true)}>
              Create run
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="danger" title="Could not load payroll runs" action={<Button size="sm" onClick={load}>Try again</Button>}>
          {error}
        </Alert>
      )}

      <RunListStats runs={runs} loading={loading} onFilter={setStatusFilter} />

      <RunsTable
        runs={runs}
        loading={loading}
        scheduleName={scheduleName}
        groupLabel={groupLabel}
        statusFilter={statusFilter}
        onStatusFilter={setStatusFilter}
        onCreate={() => setIsModalOpen(true)}
        onDelete={deleteRun}
      />
      {confirmDialog}

      {isImportOpen && <PayrollExcelImportModal onClose={() => setIsImportOpen(false)} onCommitted={() => load()} />}

      <CreateRunModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        schedules={schedules}
        payGroups={payGroups}
        onCreated={handleCreated}
      />
    </Page>
  );
};

export default RunPayrollPage;
