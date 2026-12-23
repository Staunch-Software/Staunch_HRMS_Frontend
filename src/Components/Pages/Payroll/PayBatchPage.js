// Lists Approved payroll runs; opening one shows a drawer to generate a bank
// disbursement file and review that run's generation history. If the backend's
// blocking validation refuses generation, the affected employees are listed.
//
// IMPORTANT: "generic_neft_xlsx_v1" is a PLACEHOLDER layout, not verified
// against ICICI's bulk-upload template, and company_bank_config is seeded with
// fake values. Do not use a generated file for a real disbursement until both
// are confirmed.
import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Landmark } from "lucide-react";
import { Alert, Button, Card, DataTable, Page, PageHeader, useToast } from "../../../ui";
import { payrollRunApiService } from "../../../services/payrollRunApiService";
import { payrollApiService } from "../../../services/payrollApiService";
import BankFileDrawer, { FORMAT_OPTIONS } from "./PayBatch/BankFileDrawer";
import { buildBatchRunColumns } from "./PayBatch/batchRunColumns";
import styles from "./PayBatchPage.module.css";

const PayBatchPage = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectRunId = searchParams.get("runId");

  const [runs, setRuns] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openRunId, setOpenRunId] = useState(preselectRunId || null);
  const [formatKey, setFormatKey] = useState(FORMAT_OPTIONS[0].value);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState(null); // { message, issues, warnings }
  const [batchesByRun, setBatchesByRun] = useState({});
  const [loadingBatchesFor, setLoadingBatchesFor] = useState(null);
  const [iciciConfigStatus, setIciciConfigStatus] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [runList, scheduleList] = await Promise.all([
        payrollRunApiService.listPayrollRuns(),
        payrollApiService.getPaySchedules(),
      ]);
      setRuns(runList.filter((r) => r.status === "Approved"));
      setSchedules(scheduleList);
    } catch (err) {
      setError(err.message || "Failed to load approved payroll runs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Decides whether "Submit to ICICI" is enabled; a failure just leaves it disabled.
  useEffect(() => {
    payrollRunApiService
      .getICICIConfigStatus()
      .then(setIciciConfigStatus)
      .catch(() => setIciciConfigStatus({ configured: false, missingFields: [] }));
  }, []);

  const scheduleName = (id) => schedules.find((s) => s.id === id)?.scheduleName || "Unknown";

  const loadBatches = useCallback(async (runId) => {
    setLoadingBatchesFor(runId);
    try {
      const batches = await payrollRunApiService.listDisbursementBatches(runId);
      setBatchesByRun((prev) => ({ ...prev, [runId]: batches }));
    } catch (err) {
      setError(err.message || "Failed to load bank file history.");
      toast.error(err.message || "Failed to load bank file history.", "Could not load history");
    } finally {
      setLoadingBatchesFor(null);
    }
  }, [toast]);

  useEffect(() => {
    if (preselectRunId) {
      loadBatches(preselectRunId);
    }
    // Only run once on mount for the pre-selected run from the query string.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleRun = (runId) => {
    setGenerationError(null);
    if (String(openRunId) === String(runId)) {
      setOpenRunId(null);
      return;
    }
    setOpenRunId(runId);
    if (!batchesByRun[runId]) {
      loadBatches(runId);
    }
  };

  const handleGenerate = async (runId) => {
    setGenerating(true);
    setGenerationError(null);
    try {
      await payrollRunApiService.generateDisbursementBatch(runId, formatKey);
      toast.success(`Bank file generated for run #${runId}.`);
      await loadBatches(runId);
    } catch (err) {
      setGenerationError({
        message: err.message || "Bank file generation failed.",
        issues: (err.detail && err.detail.issues) || [],
        warnings: (err.detail && err.detail.warnings) || [],
      });
    } finally {
      setGenerating(false);
    }
  };

  const openRun = openRunId === null ? null : runs.find((r) => String(r.id) === String(openRunId)) || null;

  return (
    <Page>
      <PageHeader subtitle="Generate a bank disbursement file for an approved payroll run, and re-download files generated earlier." />

      <Alert tone="warning" title="Check the file format and debit account before a real disbursement">
        <ul className={styles.issueList}>
          <li>
            <strong>generic_neft_xlsx_v1</strong> is a placeholder NEFT/RTGS layout, not verified against any bank's real
            template. It is kept only as a fallback and for comparison.
          </li>
          <li>
            <strong>icici_bulk_salary_txt_v1</strong> is the real ICICI bulk salary format, transcribed from ICICI's own API
            documentation. Submitting it through the API still needs real CORP_ID / USER_ID / AGGR_ID / AGGR_NAME / URN
            credentials from your ICICI relationship manager (see the "Submit to ICICI" button).
          </li>
          <li>
            Either way, confirm the company's debit account details (Company Bank Config) are the real account, not the
            seeded placeholder.
          </li>
        </ul>
      </Alert>

      {error && (
        <Alert tone="danger" title="Something went wrong" action={<Button size="sm" onClick={load}>Try again</Button>} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Card padding="none" title="Approved runs" subtitle="Open a run to generate its bank file or download earlier versions">
        <DataTable
          stackOnMobile
          columns={buildBatchRunColumns(scheduleName)}
          rows={runs}
          loading={loading}
          pagination
          onRowClick={(run) => toggleRun(run.id)}
          rowActions={(run) => (
            <Button size="sm" iconLeft={Landmark} onClick={() => toggleRun(run.id)}>
              Bank file
            </Button>
          )}
          caption="Approved payroll runs"
          emptyState={{
            icon: Landmark,
            title: "No approved runs yet",
            text: "Approve a payroll run first to generate its bank file.",
            action: <Button size="sm" to="/app/payroll/run-payroll">Go to Run Payroll</Button>,
          }}
        />
      </Card>

      <BankFileDrawer
        run={openRun}
        scheduleName={scheduleName}
        formatKey={formatKey}
        onFormatChange={setFormatKey}
        generating={generating}
        generationError={generationError}
        onGenerate={handleGenerate}
        batches={(openRun && batchesByRun[openRun.id]) || []}
        loadingBatches={openRun !== null && String(loadingBatchesFor) === String(openRun.id)}
        iciciConfigStatus={iciciConfigStatus}
        onBatchUpdated={() => openRun && loadBatches(openRun.id)}
        onClose={() => openRun && toggleRun(openRun.id)}
      />
    </Page>
  );
};

export default PayBatchPage;
