// Monthly attendance processing for BIOMETRIC / MUSTER pay groups: process a
// month, review per-employee totals and days, send the LOP to payroll.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Play, Send } from "lucide-react";
import styles from "./MonthlySummaryContent.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import TextInput from "../../../ui/TextInput";
import Select from "../../../ui/Select";
import Toolbar, { SearchInput } from "../../../ui/Toolbar";
import { useToast } from "../../../ui/Toast";
import MonthlySummaryStats from "./MonthlySummaryStats";
import MonthlySummaryAlerts from "./MonthlySummaryAlerts";
import MonthlySummaryTable from "./MonthlySummaryTable";
import MonthlyEmployeeDetail from "./MonthlyEmployeeDetail";
import SendToPayrollModal from "./SendToPayrollModal";
import ProcessCheckModal from "./ProcessCheckModal";
import { fmtDays } from "./attendanceCalendarUtils";
import { FILTERS, PROCESSED_SOURCES, monthLabel, previousMonth } from "./monthlySummaryUtils";
import { attendanceApiService } from "../../../services/attendanceApiService";
import { payGroupApiService } from "../../../services/payGroupApiService";

const MonthlySummaryContent = () => {
  const toast = useToast();
  const [groups, setGroups] = useState([]);
  const [groupId, setGroupId] = useState("");
  const [month, setMonth] = useState(previousMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [checking, setChecking] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    payGroupApiService
      .listPayGroups()
      .then((all) => {
        const usable = all.filter((g) => g.isActive && PROCESSED_SOURCES.includes(g.params.attendance_source));
        setGroups(usable);
        if (usable.length) setGroupId(String(usable[0].id));
      })
      .catch((err) => setError(err.message || "Could not load pay groups."));
  }, []);

  const load = useCallback(async () => {
    if (!groupId || !month) return;
    setLoading(true);
    setError("");
    try {
      setData(await attendanceApiService.getMonthResults({ month, payGroupId: groupId }));
    } catch (err) {
      setData(null);
      setError(err.message || "Could not load the month.");
    } finally {
      setLoading(false);
    }
  }, [groupId, month]);

  useEffect(() => {
    setExpanded(null);
    setConfirming(false);
    setChecking(false);
    setLocked(null);
    load();
  }, [load]);

  const requestProcess = () => {
    if (data && (data.uncoveredSyncDates.length > 0 || data.unsettledFrom)) setChecking(true);
    else process();
  };

  const syncMissing = async () => {
    setSyncing(true);
    try {
      const { runs } = await attendanceApiService.catchUpSync();
      const failed = runs.find((r) => r.status !== "success");
      if (failed) toast.error(failed.errorMessage || "unknown error", "Sync failed");
      else toast.success("Missing days synced from Matrix.");
      const next = await attendanceApiService.getMonthResults({ month, payGroupId: groupId });
      setData(next);
      if (!failed && next.uncoveredSyncDates.length === 0 && !next.unsettledFrom) {
        setChecking(false);
        await process();
      }
    } catch (err) {
      toast.error(err.message, "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const process = async () => {
    setChecking(false);
    setBusy(true);
    setError("");
    setLocked(null);
    setConfirming(false);
    try {
      const result = await attendanceApiService.processMonth({ month, payGroupId: groupId });
      setData(result);
      toast.success(`Processed ${result.processed} employee(s) for ${monthLabel(month)}.`);
    } catch (err) {
      setError(err.message || "Processing failed.");
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setBusy(true);
    setError("");
    setLocked(null);
    try {
      const r = await attendanceApiService.sendToPayroll({ month, payGroupId: groupId });
      toast.show({
        type: "success",
        title: "Sent to payroll",
        duration: 9000,
        message:
          `Sent ${r.sent} employee(s) for ${monthLabel(month)}: total LOP ${fmtDays(r.totalLop)} day(s); ` +
          `${r.inputsCreated} monthly input(s) created, ${r.inputsUpdated} updated.`,
      });
      await load();
    } catch (err) {
      if (err.detail && err.detail.locked_employees) setLocked({ message: err.message, employees: err.detail.locked_employees });
      else setError(err.message || "Sending to payroll failed.");
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  };

  const results = useMemo(() => data?.results || [], [data]);
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const test = (FILTERS.find((f) => f.value === filter) || {}).test;
    return results.filter(
      (r) =>
        (!term || `${r.employeeCode} ${r.employeeName || ""} ${r.department || ""}`.toLowerCase().includes(term)) &&
        (!test || test(r))
    );
  }, [results, search, filter]);

  const totalLop = results.reduce((sum, r) => sum + r.lopDays, 0);
  const group = groups.find((g) => String(g.id) === groupId);
  const openRow = results.find((r) => r.employeeId === expanded) || null;
  const groupOptions = groups.map((g) => ({ value: String(g.id), label: `${g.name} (${g.params.attendance_source})` }));

  return (
    <>
      <PageHeader
        subtitle="Resolves every day under the attendance policy and sends LOP to payroll. Only pay groups whose attendance source is Biometric or Muster are listed."
        actions={
          <>
            <TextInput type="month" aria-label="Month" className={styles.month} value={month} onChange={(e) => setMonth(e.target.value)} />
            <div className={styles.group}>
              <Select aria-label="Pay group" options={groupOptions} value={groupId} onChange={(v) => setGroupId(v || "")}
                placeholder="No biometric / muster groups" isSearchable={groups.length > 6} />
            </div>
            <Button iconLeft={Play} onClick={requestProcess} loading={busy && !confirming} disabled={busy || !groupId}>
              {busy && !confirming ? "Working..." : "Process"}
            </Button>
            <Button variant="primary" iconLeft={Send} onClick={() => setConfirming(true)} disabled={busy || results.length === 0}>
              Send to payroll
            </Button>
          </>
        }
      />
      <MonthlySummaryAlerts error={error} locked={locked} data={data} onRetry={load} />
      <MonthlySummaryStats data={data} results={results} loading={loading} />
      <Card padding="none">
        <Toolbar inset>
          <SearchInput size="sm" value={search} onChange={setSearch} placeholder="Code, name or department" />
          <div className={styles.filter}>
            <Select size="sm" aria-label="Show" options={FILTERS} value={filter} onChange={(v) => setFilter(v || "all")} isSearchable={false} />
          </div>
        </Toolbar>
        <MonthlySummaryTable
          rows={rows}
          loading={loading}
          onOpen={(r) => setExpanded(r.employeeId)}
          emptyText={results.length === 0 ? `Not processed yet for ${monthLabel(month)}. Click Process.` : "No employees match the search / filter."}
        />
      </Card>
      <MonthlyEmployeeDetail row={openRow} month={month} payGroupId={groupId} onReprocessed={load} onClose={() => setExpanded(null)} />
      <ProcessCheckModal open={checking} data={data} month={month} syncing={syncing} onSync={syncMissing}
        onProcess={process} onClose={() => setChecking(false)} />
      <SendToPayrollModal open={confirming} busy={busy} count={results.length} groupName={group?.name} month={month}
        totalLop={totalLop} notProcessed={data?.notProcessed?.length || 0} onConfirm={send} onClose={() => setConfirming(false)} />
    </>
  );
};

export default MonthlySummaryContent;
