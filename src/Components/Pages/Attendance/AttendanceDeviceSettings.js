// AttendanceDeviceSettings.js - Matrix device modes and recomputing daily attendance.
import React, { useCallback, useEffect, useState } from "react";
import { Cpu, RefreshCw } from "lucide-react";
import { Alert, Button, Card, DataTable, DateInput, FormField, Select, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { attendanceSettingsApiService as api } from "../../../services/attendanceSettingsApiService";
import { formatDate } from "../../../services/leaveApiService";
import styles from "./AttendanceSettings.module.css";

const MODES = [
  { value: "IN_OUT", label: "In/Out readers (first IN, last OUT)" },
  { value: "SINGLE", label: "Single reader (first punch, last punch)" },
];

const isoDay = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
};

const deviceName = (device) => device.display_name || device.device_name || "Mobile app";

export const DeviceSettings = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api
        .listDevices()
        .then((rows) => setDevices(rows || []))
        .catch((err) => setError(err.message || "Failed to load devices."))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const changeMode = async (device, mode) => {
    if (!mode || mode === device.mode) return;
    const name = deviceName(device);
    const ok = await confirm({
      title: "Change device mode?",
      message: `Change "${name}" to ${mode === "SINGLE" ? "a single reader" : "In/Out readers"}? Daily attendance of the last 62 days is recomputed.`,
      confirmLabel: "Change and recompute",
    });
    if (!ok) return;
    setBusyId(device.id);
    try {
      const result = await api.updateDevice(device.id, { mode });
      toast.success(
        `${result.days_recomputed} employee-day(s) recomputed (${formatDate(result.recomputed_from)} to ${formatDate(result.recomputed_to)}).`,
        `${name} saved`
      );
      load();
    } catch (err) {
      toast.error(err.message || "Could not change the device.");
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    { key: "name", header: "Device", sortable: true, sortValue: deviceName, render: deviceName },
    {
      key: "device_name",
      header: "Name in Matrix",
      render: (d) => <span className={styles.muted}>{d.device_name ? d.device_name : "(blank: mobile app)"}</span>,
    },
    {
      key: "mode",
      header: "Mode",
      minWidth: 280,
      render: (d) => (
        <div className={styles.monthSelect}>
          <Select options={MODES} value={d.mode} size="sm" isSearchable={false} isDisabled={busyId === d.id}
            isLoading={busyId === d.id} aria-label={`Mode of ${deviceName(d)}`} onChange={(v) => changeMode(d, v)} />
        </div>
      ),
    },
  ];

  return (
    <Card padding="none" title="Devices"
      subtitle="How each biometric device's punches become entry and exit. In/Out devices have separate IN and OUT readers; single-reader devices record every punch the same way, so their first punch is an entry and their last punch (when there are two or more) an exit. On a day with punches at several devices the earliest entry and the latest exit are used. Changing a mode recomputes the last 62 days; Monthly Summary needs processing again afterwards.">
      {error && <div className={styles.cardAlerts}><Alert tone="danger">{error}</Alert></div>}
      <DataTable columns={columns} rows={devices} loading={loading} caption="Attendance devices"
        emptyState={{ icon: Cpu, title: "No devices yet", text: "Devices appear here after the first Matrix sync." }} />
      {confirmDialog}
    </Card>
  );
};

export const RecomputeAttendance = () => {
  const toast = useToast();
  const [dateFrom, setDateFrom] = useState(daysAgo(30));
  const [dateTo, setDateTo] = useState(daysAgo(0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setError("");
    if (!dateFrom || !dateTo || dateTo < dateFrom) return setError("Choose a valid date range.");
    setBusy(true);
    try {
      const result = await api.recomputeAttendance(dateFrom, dateTo);
      toast.success(`${result.days_recomputed} employee-day(s) recomputed from the stored punches.`, "Recompute finished");
    } catch (err) {
      setError(err.message || "Recompute failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Recompute attendance"
      subtitle="Rebuilds daily entry and exit from the punches already synced from Matrix (no Matrix call), using the current device modes. Up to 92 days at a time. Corrections made by HR are kept.">
      <div className={styles.stack}>
        {error && <Alert tone="danger">{error}</Alert>}
        <div className={styles.rangeRow}>
          <FormField label="From">
            <DateInput value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </FormField>
          <FormField label="To">
            <DateInput value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </FormField>
          <Button variant="primary" iconLeft={RefreshCw} onClick={run} loading={busy}>
            {busy ? "Recomputing..." : "Recompute"}
          </Button>
        </div>
      </div>
    </Card>
  );
};
