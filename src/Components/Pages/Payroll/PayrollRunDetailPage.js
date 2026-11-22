// Routed at payroll/run-payroll/:runId. Shows a run's status, lets the user
// enter or upload variable inputs, calculate, review line items (with a
// per-employee computation breakdown), and approve.
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Page, PageHeader, StatusPill, formatDate, useToast } from "../../../ui";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import { leaveApiService } from "../../../services/leaveApiService";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import VariableInputsForm from "./VariableInputsForm";
import ExcelUploadModal from "./ExcelUploadModal";
import RunSourceBadge from "./RunSourceBadge";
import { periodLabel, runTypeLabel } from "./runFormat";
import {
  CALCULATED_STATUSES,
  EDITABLE_STATUSES,
  buildBlockingIssues,
  buildDuplicateAccountWarnings,
  payGroupMeta,
  summariseTds,
} from "./RunDetail/runChecks";
import RunHeaderActions from "./RunDetail/RunHeaderActions";
import RunIssues from "./RunDetail/RunIssues";
import RunTotals from "./RunDetail/RunTotals";
import LineItemsCard from "./RunDetail/LineItemsCard";
import ApproveRunModal from "./RunDetail/ApproveRunModal";
import useConfirm from "../../Shared/useConfirm";
import { RunDetailSkeleton, RunNotFound } from "./RunDetail/RunDetailFallback";
import styles from "./PayrollRunDetailPage.module.css";

const PayrollRunDetailPage = () => {
  const { runId } = useParams();
  const { employees } = useEmployees();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirm, confirmDialog] = useConfirm();

  const [run, setRun] = useState(null);
  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(null); // null | "calculate" | "approve"
  const [error, setError] = useState("");
  const [uploadModalMode, setUploadModalMode] = useState(null); // null | "variable-inputs" | "final-sheet"
  const [approveOpen, setApproveOpen] = useState(false);
  const [loadCount, setLoadCount] = useState(0);
  const [makerChecker, setMakerChecker] = useState(false);

  useEffect(() => {
    leaveApiService.hr
      .approvalSettings()
      .then((s) => setMakerChecker(!!s?.payroll_maker_checker))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const runData = await payrollRunApiService.getPayrollRun(runId);
      setRun(runData);
      if (CALCULATED_STATUSES.includes(runData.status)) {
        const items = await payrollRunApiService.getRunLineItems(runId);
        setLineItems(items);
      }
    } catch (err) {
      setError(err.message || "Failed to load payroll run.");
    } finally {
      setLoading(false);
      setLoadCount((c) => c + 1);
    }
  }, [runId]);

  useEffect(() => {
    setRun(null);
    setLineItems([]);
    load();
  }, [load]);

  const handleCalculate = async () => {
    setBusyAction("calculate");
    setError("");
    try {
      const result = await payrollRunApiService.calculateRun(runId);
      await load();
      if (result?.status === "Failed") toast.error(result.errorMessage || "Calculation failed.", "Calculation failed");
      else toast.success(`Run #${runId} calculated.`);
    } catch (err) {
      toast.error(err.message || "Calculation failed.", "Could not calculate");
    } finally {
      setBusyAction(null);
    }
  };

  const handleApprove = async () => {
    setBusyAction("approve");
    setError("");
    try {
      await payrollRunApiService.approveRun(runId);
      setApproveOpen(false);
      await load();
      toast.success(`Run #${runId} approved.`);
    } catch (err) {
      toast.error(err.message || "Approval failed.", "Could not approve");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmit = async () => {
    setBusyAction("submit");
    try {
      await payrollRunApiService.submitRun(runId);
      await load();
      toast.success(`Run #${runId} submitted. Another HR user must approve it.`);
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not submit");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete payroll run #${runId}?`,
      message:
        run.status === "Approved"
          ? "This run is approved. Its calculated pay and any bank file generated for it will be removed. This cannot be undone."
          : "Its calculated pay lines will be removed. Variable inputs and attendance stay. This cannot be undone.",
      confirmLabel: "Delete run",
      danger: true,
    });
    if (!ok) return;
    setBusyAction("delete");
    try {
      await payrollRunApiService.deleteRun(runId);
      toast.success(`Run #${runId} deleted.`);
      navigate("/app/payroll/run-payroll");
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not delete");
      setBusyAction(null);
    }
  };

  if (!run) {
    if (loading) return <RunDetailSkeleton runId={runId} />;
    return <RunNotFound runId={runId} error={error} onRetry={load} />;
  }

  const activeEmployees = (employees || []).filter((e) => e.status === "Active");
  const canCalculate = EDITABLE_STATUSES.includes(run.status);
  const canUpload = EDITABLE_STATUSES.includes(run.status);
  const isCalculated = CALCULATED_STATUSES.includes(run.status);
  const blockingIssues = isCalculated ? buildBlockingIssues(lineItems) : [];
  const duplicateWarnings = isCalculated ? buildDuplicateAccountWarnings(lineItems) : [];
  const approvable = makerChecker ? ["PendingApproval"] : ["Calculated", "PendingApproval"];
  const canApprove = approvable.includes(run.status) && blockingIssues.length === 0;
  const canSubmit = makerChecker && run.status === "Calculated" && blockingIssues.length === 0;
  const tds = isCalculated && lineItems.length ? summariseTds(lineItems) : null;
  const group = isCalculated ? payGroupMeta(lineItems) : null;
  const subtitle = [
    group?.code,
    periodLabel(run.periodStart, run.periodEnd),
    `Pay date ${formatDate(run.payDate)}`,
    runTypeLabel(run.runType),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Run Payroll", to: "/app/payroll/run-payroll" }, { label: `Run #${run.id}` }]}
        title={`Payroll run #${run.id}`}
        subtitle={subtitle}
        actions={
          <RunHeaderActions
            run={run}
            busyAction={busyAction}
            canUpload={canUpload}
            canCalculate={canCalculate}
            canApprove={canApprove}
            canSubmit={canSubmit}
            canDelete={run.status !== "Paid"}
            onDelete={handleDelete}
            onUpload={setUploadModalMode}
            onCalculate={handleCalculate}
            onApprove={() => setApproveOpen(true)}
            onSubmit={handleSubmit}
          />
        }
      >
        <div className={styles.headerBadges}>
          <StatusPill status={run.status} />
          <RunSourceBadge source={run.source} size="md" />
          {group?.version !== undefined && group?.version !== null && (
            <span className={styles.headerNote}>Pay group definition v{group.version}</span>
          )}
          {makerChecker && run.status === "PendingApproval" && (
            <span className={styles.headerNote}>
              Submitted by {run.submittedBy || "-"}
              {run.calculatedBy && run.calculatedBy !== run.submittedBy ? `, calculated by ${run.calculatedBy}` : ""}; a
              different HR user must approve
            </span>
          )}
        </div>
      </PageHeader>

      <RunIssues
        run={run}
        error={error}
        onRetry={load}
        blockingIssues={blockingIssues}
        duplicateWarnings={duplicateWarnings}
      />

      {run.totalNet != null && <RunTotals run={run} tds={tds} />}

      {!isCalculated && (
        <VariableInputsForm
          key={loadCount}
          employees={activeEmployees}
          periodStart={run.periodStart}
          periodEnd={run.periodEnd}
          disabled={Boolean(busyAction)}
        />
      )}

      {isCalculated && <LineItemsCard lineItems={lineItems} loading={loading && lineItems.length === 0} runId={run.id} />}

      {uploadModalMode && (
        <ExcelUploadModal runId={runId} mode={uploadModalMode} onClose={() => setUploadModalMode(null)} onCommitted={load} />
      )}

      <ApproveRunModal
        run={run}
        open={approveOpen}
        busy={busyAction === "approve"}
        onClose={() => setApproveOpen(false)}
        onConfirm={handleApprove}
        warningCount={duplicateWarnings.length}
      />
      {confirmDialog}
    </Page>
  );
};

export default PayrollRunDetailPage;
