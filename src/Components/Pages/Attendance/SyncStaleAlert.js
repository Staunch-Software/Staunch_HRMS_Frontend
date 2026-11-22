// Warns when the Matrix sync has fallen behind (missed nights) and syncs the missing range.
import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import Alert from "../../../ui/Alert";
import Button from "../../../ui/Button";
import { useToast } from "../../../ui/Toast";
import { formatDate } from "../../../ui/format";
import { attendanceApiService } from "../../../services/attendanceApiService";

const SyncStaleAlert = ({ status, onSynced }) => {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!status || !status.stale) return null;

  const syncMissing = async () => {
    setBusy(true);
    try {
      const { runs, status: next } = await attendanceApiService.catchUpSync();
      const failed = runs.find((r) => r.status !== "success");
      if (failed) toast.error(failed.errorMessage || "unknown error", "Sync failed");
      else {
        const fetched = runs.reduce((sum, r) => sum + (r.recordsFetched || 0), 0);
        const added = runs.reduce((sum, r) => sum + (r.recordsNew || 0), 0);
        toast.success(`${fetched} punches fetched, ${added} new.`, "Synced missing days");
      }
      if (onSynced) await onSynced(next);
    } catch (err) {
      toast.error(err.message, "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  const range = `${formatDate(status.syncFrom)} to ${formatDate(status.syncTo)}`;
  return (
    <Alert
      tone="warning"
      title={
        status.coveredThrough
          ? `Attendance last fully synced up to ${formatDate(status.coveredThrough)}`
          : "Attendance has not been synced from Matrix yet"
      }
      action={
        <Button size="sm" variant="primary" iconLeft={RefreshCw} loading={busy} disabled={busy || status.running}
          onClick={syncMissing}>
          {busy ? "Syncing..." : "Sync now"}
        </Button>
      }
    >
      The nightly sync did not run for some days (the server was probably off), so punches after that date may be
      missing. Sync now fetches {range}.
      {status.running && " A sync is running right now."}
    </Alert>
  );
};

export default SyncStaleAlert;
