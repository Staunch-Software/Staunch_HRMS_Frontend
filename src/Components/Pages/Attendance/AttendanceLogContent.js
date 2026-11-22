import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarPlus, RefreshCw, Upload } from "lucide-react";
import styles from "./AttendanceLogContent.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import { StatusPill } from "../../../ui/Badge";
import { useToast } from "../../../ui/Toast";
import AttendanceLogStats from "./AttendanceLogStats";
import AttendanceLogFilters, { EMPTY_FILTERS } from "./AttendanceLogFilters";
import AttendanceLogTable from "./AttendanceLogTable";
import AttendancePunchesDrawer from "./AttendancePunchesDrawer";
import AttendanceUploadModal from "./AttendanceUploadModal";
import AttendanceDayEditDialog from "./AttendanceDayEditDialog";
import SyncStaleAlert from "./SyncStaleAlert";
import { formatSyncTime, matchesStatus, toIsoDate } from "./attendanceLogUtils";
import { formatDate } from "../../../ui/format";
import { attendanceApiService } from "../../../services/attendanceApiService";
import { attendanceSettingsApiService } from "../../../services/attendanceSettingsApiService";
import { employeeApiService } from "../../../services/employeeApiService";

const TRIGGER_LABELS = { scheduler: "scheduled", startup: "startup catch-up", catchup: "catch-up" };

const AttendanceLogContent = () => {
  const toast = useToast();
  const today = toIsoDate(new Date());
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSync, setLastSync] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [grace, setGrace] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showUpload, setShowUpload] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [punchRow, setPunchRow] = useState(null);
  const [employees, setEmployees] = useState(null);
  const rangeInvalid = dateTo < dateFrom;

  const loadDaily = useCallback(async () => {
    if (rangeInvalid) return;
    setLoading(true);
    setError("");
    try {
      setRows(await attendanceApiService.getDaily({ dateFrom, dateTo }));
    } catch (err) {
      setError(err.message || "Failed to load attendance.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, rangeInvalid]);

  useEffect(() => { loadDaily(); }, [loadDaily]);
  const loadSyncInfo = useCallback(() => {
    attendanceApiService.getSyncRuns(1).then((runs) => setLastSync(runs[0] || null)).catch(() => setLastSync(null));
    attendanceApiService.getSyncStatus().then(setSyncStatus).catch(() => setSyncStatus(null));
  }, []);

  useEffect(() => {
    loadSyncInfo();
    attendanceSettingsApiService.getPolicy().then((p) => setGrace(p?.default?.grace_until || null)).catch(() => {});
  }, [loadSyncInfo]);

  const handleSyncNow = async () => {
    if (rangeInvalid) return;
    setSyncing(true);
    try {
      const run = await attendanceApiService.syncNow({ dateFrom, dateTo });
      setLastSync(run);
      attendanceApiService.getSyncStatus().then(setSyncStatus).catch(() => {});
      if (run.status === "success") {
        toast.success(
          `${run.recordsFetched} punches fetched, ${run.recordsNew} new, ${run.daysRecomputed} employee-days updated.`,
          "Synced from Matrix"
        );
      } else {
        toast.error(run.errorMessage || "unknown error", "Sync failed");
      }
      await loadDaily();
    } catch (err) {
      toast.error(err.message, "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const openAddDay = async () => {
    setEditTarget({ row: null });
    if (employees === null) {
      try {
        setEmployees(await employeeApiService.getEmployees());
      } catch (err) {
        setEmployees([]);
      }
    }
  };

  const handleCorrectionSaved = async () => {
    setEditTarget(null);
    toast.success("Attendance correction saved.");
    await loadDaily();
  };

  const departmentOptions = useMemo(() => [...new Set(rows.map((r) => r.department).filter(Boolean))].sort(), [rows]);

  const logData = useMemo(() => {
    const term = filters.employee.trim().toLowerCase();
    return rows.filter((row) => {
      const name = (row.employeeName || row.username || "").toLowerCase();
      const employeeMatch = !term || row.employeeCode.toLowerCase().includes(term) || name.includes(term);
      const departmentMatch = !filters.department || row.department === filters.department;
      return employeeMatch && departmentMatch && matchesStatus(row, filters.status);
    });
  }, [rows, filters]);

  const filtersActive = Boolean(filters.status || filters.department || filters.employee);
  const range = dateTo !== dateFrom ? `${formatDate(dateFrom)} to ${formatDate(dateTo)}` : formatDate(dateFrom);

  const syncLine = lastSync ? (
    <span className={styles.syncLine}>
      Last sync {formatSyncTime(lastSync.finishedAt || lastSync.startedAt)}
      <StatusPill status={lastSync.status} size="sm" />
      {TRIGGER_LABELS[lastSync.triggeredBy] && <span>{TRIGGER_LABELS[lastSync.triggeredBy]}</span>}
    </span>
  ) : (
    "Last sync: never"
  );

  return (
    <>
      <PageHeader
        subtitle={syncLine}
        actions={
          <>
            <Button iconLeft={Upload} onClick={() => setShowUpload(true)} title="Upload daily corrections, a monthly muster or site days present">
              Upload attendance
            </Button>
            <Button iconLeft={CalendarPlus} onClick={openAddDay} title="Add a day for an employee with no biometric punches">
              Add day
            </Button>
            <Button variant="primary" iconLeft={RefreshCw} loading={syncing} disabled={rangeInvalid} onClick={handleSyncNow}
              title="Fetch punches from Matrix COSEC for the selected range">
              {syncing ? "Syncing..." : "Sync now"}
            </Button>
          </>
        }
      />
      <SyncStaleAlert
        status={syncStatus}
        onSynced={async () => {
          loadSyncInfo();
          await loadDaily();
        }}
      />
      {rangeInvalid && <Alert tone="warning">"To" date must be on or after "From" date.</Alert>}
      {error && (
        <Alert tone="danger" title="Could not load attendance" action={<Button size="sm" onClick={loadDaily}>Try again</Button>}>
          {error}
        </Alert>
      )}
      <AttendanceLogStats rows={rows} dateFrom={dateFrom} dateTo={dateTo} grace={grace} loading={loading} />
      <Card
        padding="none"
        footer={
          !loading && !error && rows.length > 0 ? (
            <span className={styles.footnote}>
              Showing {logData.length} of {rows.length} employee-days. * Check-out is the last punch of the day when no OUT
              punch was recorded (the New Office device records IN only). Times in italics were corrected by HR (hover for
              the biometric value).
            </span>
          ) : null
        }
      >
        <AttendanceLogFilters
          dateFrom={dateFrom}
          dateTo={dateTo}
          maxDate={today}
          onDateFrom={setDateFrom}
          onDateTo={setDateTo}
          filters={filters}
          onChange={setFilters}
          departmentOptions={departmentOptions}
        />
        <AttendanceLogTable
          rows={logData}
          loading={loading}
          emptyText={`No records for ${range}${filtersActive ? " with the applied filters" : ""}. Use "Sync now" to fetch from Matrix.`}
          onShowPunches={setPunchRow}
          onEdit={(row) => setEditTarget({ row })}
        />
      </Card>

      <AttendancePunchesDrawer
        row={punchRow}
        onClose={() => setPunchRow(null)}
        onEdit={(row) => {
          setPunchRow(null);
          setEditTarget({ row });
        }}
      />
      {showUpload && (
        <AttendanceUploadModal defaultMonth={dateFrom.slice(0, 7)} onClose={() => setShowUpload(false)} onCommitted={loadDaily} />
      )}
      {editTarget && (
        <AttendanceDayEditDialog
          row={editTarget.row}
          employees={employees || []}
          defaultDate={dateFrom}
          onClose={() => setEditTarget(null)}
          onSaved={handleCorrectionSaved}
        />
      )}
    </>
  );
};

export default AttendanceLogContent;
