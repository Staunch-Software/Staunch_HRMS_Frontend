// SaturdayOffSettings.js - HR's chosen Saturday off for each month (HR_MONTHLY policies).
import React, { useCallback, useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, Select, Toolbar, useToast } from "../../../ui";
import { attendanceSettingsApiService as api } from "../../../services/attendanceSettingsApiService";
import { MONTHS, locationOptions, yearOptions } from "./attendancePolicy";
import styles from "./AttendanceSettings.module.css";

const dayLabel = (iso) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "";
const monthName = (row) => MONTHS[Number(row.month.slice(5, 7)) - 1];

const StateBadge = ({ row }) => {
  if (row.off_date) return <Badge tone="success" size="sm" dot>Chosen</Badge>;
  if (row.inherited_date) return <Badge tone="info" size="sm">All-locations choice</Badge>;
  return <Badge tone="warning" size="sm">Assumed 2nd Saturday</Badge>;
};

const SaturdayOffSettings = ({ locations, mode }) => {
  const toast = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [locationId, setLocationId] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({}); // month -> chosen date ('' = not chosen)
  const [busyMonth, setBusyMonth] = useState(null);

  const load = useCallback(
    () =>
      api
        .getSaturdayOffs(year, locationId)
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((err) => setError(err.message || "Failed to load the Saturday offs.")),
    [year, locationId]
  );

  useEffect(() => {
    setDrafts({});
    load();
  }, [load]);

  const valueOf = (row) => drafts[row.month] ?? (row.off_date || "");

  const save = async (row) => {
    const value = valueOf(row);
    setBusyMonth(row.month);
    try {
      if (value) await api.setSaturdayOff(row.month, value, locationId);
      else await api.deleteSaturdayOff(row.month, locationId);
      toast.success(`Saturday off for ${monthName(row)} ${row.month.slice(0, 4)} saved.`);
      setDrafts(({ [row.month]: _saved, ...rest }) => rest);
      load();
    } catch (err) {
      toast.error(err.message || "Could not save the Saturday off.");
    } finally {
      setBusyMonth(null);
    }
  };

  const columns = [
    { key: "month", header: "Month", render: (row) => monthName(row) },
    {
      key: "choice",
      header: "Saturday off",
      render: (row) => (
        <div className={styles.monthSelect}>
          <Select size="sm" isClearable isSearchable={false} isDisabled={busyMonth === row.month}
            aria-label={`Saturday off for ${monthName(row)}`}
            placeholder={row.inherited_date
              ? `Same as all locations (${dayLabel(row.inherited_date)})`
              : `Not chosen - assumed 2nd Saturday (${dayLabel(row.assumed_date)})`}
            options={row.saturdays.map((day) => ({ value: day, label: dayLabel(day) }))}
            value={valueOf(row) || null}
            onChange={(v) => setDrafts((prev) => ({ ...prev, [row.month]: v || "" }))} />
        </div>
      ),
    },
    { key: "state", header: "Status", render: (row) => <StateBadge row={row} /> },
  ];

  return (
    <Card padding="none" title="Saturday off"
      subtitle={mode === "HR_MONTHLY"
        ? "One Saturday off per month, chosen here. Until a month is chosen the 2nd Saturday is assumed and the Monthly Summary shows a warning. Attendance processing and leave day counts use the chosen Saturday; process the month again after changing it."
        : undefined}>
      <Toolbar inset>
        <div className={styles.filterField}>
          <Select options={yearOptions(currentYear - 1, currentYear + 1)} value={year} onChange={(v) => setYear(Number(v))}
            isSearchable={false} size="sm" aria-label="Year" />
        </div>
        <div className={styles.monthSelect}>
          <Select options={locationOptions(locations, " only")} value={locationId || null} placeholder="All locations"
            isClearable size="sm" aria-label="Applies to" onChange={(v) => setLocationId(v || "")} />
        </div>
      </Toolbar>
      {(mode !== "HR_MONTHLY" || error) && (
        <div className={styles.cardAlerts}>
          {mode !== "HR_MONTHLY" && (
            <Alert tone="warning" title="These choices are ignored right now">
              The default policy uses fixed Saturdays. Set "Saturday off" to "HR chooses one Saturday each month" on the
              Policy tab to use them.
            </Alert>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
        </div>
      )}
      <DataTable
        columns={columns}
        rows={data?.months || []}
        rowKey={(row) => `${row.month}-${locationId}`}
        loading={!data && !error}
        skeletonRows={6}
        rowActions={(row) => {
          const dirty = (row.off_date || "") !== valueOf(row);
          return (
            <Button size="sm" variant={dirty ? "primary" : "secondary"} disabled={!dirty || busyMonth === row.month}
              loading={busyMonth === row.month} onClick={() => save(row)}>
              Save
            </Button>
          );
        }}
        emptyState={{ icon: CalendarCheck, title: "No months to show" }}
        caption="Saturday off per month"
      />
    </Card>
  );
};

export default SaturdayOffSettings;
