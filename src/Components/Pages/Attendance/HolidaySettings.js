// Holiday calendar: list by year, add / edit / delete and Excel import.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, FileSpreadsheet, Pencil, Plus, Trash2 } from "lucide-react";
import ImportFormatGuide from "../../Shared/ImportFormatGuide";
import { HOLIDAY_FORMAT } from "../../Shared/importFormats";
import { Alert, Button, Card, DataTable, IconButton, Select, StatusPill, Toolbar, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { attendanceSettingsApiService as api } from "../../../services/attendanceSettingsApiService";
import { formatDate } from "../../../services/leaveApiService";
import { yearOptions } from "./attendancePolicy";
import HolidayFormModal from "./HolidayFormModal";
import styles from "./AttendanceSettings.module.css";

const emptyHoliday = (year) => ({ id: null, date: `${year}-01-01`, name: "", work_location_id: "", is_active: true });
const weekday = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" });

const COLUMNS = [
  { key: "date", header: "Date", sortable: true, render: (row) => formatDate(row.date) },
  { key: "day", header: "Day", render: (row) => weekday(row.date) },
  { key: "name", header: "Holiday", sortable: true },
  { key: "work_location_name", header: "Location", sortable: true, render: (row) => row.work_location_name || "All locations" },
  { key: "is_active", header: "Status", render: (row) => <StatusPill status={row.is_active ? "Active" : "Inactive"} size="sm" /> },
];

const HolidaySettings = ({ locations }) => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [importResult, setImportResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [templateBusy, setTemplateBusy] = useState(false);
  const fileRef = useRef(null);

  const downloadTemplate = async () => {
    setTemplateBusy(true);
    try {
      await api.downloadHolidayTemplate(year);
    } catch (err) {
      toast.error(err.message || "Could not download the template.");
    } finally {
      setTemplateBusy(false);
    }
  };

  const load = useCallback(
    () =>
      api
        .listHolidays(year)
        .then((data) => {
          setRows(data || []);
          setError("");
        })
        .catch((err) => setError(err.message || "Failed to load holidays."))
        .finally(() => setLoading(false)),
    [year]
  );

  useEffect(() => {
    load();
  }, [load]);

  const openEditor = (holiday) => {
    setFormError("");
    setEditing(holiday);
  };

  const save = async () => {
    setFormError("");
    if (!editing.date || !editing.name.trim()) return setFormError("Date and name are required.");
    const payload = {
      date: editing.date,
      name: editing.name.trim(),
      work_location_id: editing.work_location_id ? Number(editing.work_location_id) : null,
      is_active: editing.is_active,
    };
    setBusy(true);
    try {
      if (editing.id) await api.updateHoliday(editing.id, payload);
      else await api.createHoliday(payload);
      toast.success(`Holiday "${payload.name}" saved.`);
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err.message || "Could not save the holiday.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    const ok = await confirm({
      title: "Delete holiday?",
      message: `Delete holiday "${row.name}" on ${formatDate(row.date)}?`,
      confirmLabel: "Delete holiday",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteHoliday(row.id);
      toast.success(`Holiday "${row.name}" deleted.`);
      load();
    } catch (err) {
      toast.error(err.message || "Could not delete the holiday.");
    }
  };

  const importFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    setImportResult(null);
    try {
      setImportResult(await api.importHolidays(file));
      load();
    } catch (err) {
      setError(err.message || "The import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="none" title="Holidays"
      subtitle="Add holidays one by one, or import the year's list from Excel (see File format below).">
      <Toolbar
        inset
        actions={
          <>
            <Button iconLeft={FileSpreadsheet} onClick={() => fileRef.current?.click()} disabled={busy}>Import Excel</Button>
            <Button variant="primary" iconLeft={Plus} onClick={() => openEditor(emptyHoliday(year))}>Add holiday</Button>
            <input ref={fileRef} type="file" accept=".xlsx" className="sr-only" tabIndex={-1} onChange={importFile} />
          </>
        }
      >
        <div className={styles.filterField}>
          <Select options={yearOptions(currentYear - 1, currentYear + 2)} value={year} onChange={(v) => setYear(Number(v))}
            isSearchable={false} size="sm" aria-label="Year" />
        </div>
      </Toolbar>
      <div className={styles.cardAlerts}>
        <ImportFormatGuide spec={HOLIDAY_FORMAT} onTemplate={downloadTemplate} templateBusy={templateBusy} />
      </div>
      {(error || importResult) && (
        <div className={styles.cardAlerts}>
          {error && <Alert tone="danger">{error}</Alert>}
          {importResult && (
            <Alert tone={importResult.errors.length ? "warning" : "success"} onClose={() => setImportResult(null)}
              title={`Imported ${importResult.created} holiday(s), skipped ${importResult.skipped} already present.`}>
              {importResult.errors.length > 0 && (
                <ul className={styles.errorList}>
                  {importResult.errors.map((err) => (
                    <li key={`${err.row_number}-${err.message}`}>Row {err.row_number}: {err.message}</li>
                  ))}
                </ul>
              )}
            </Alert>
          )}
        </div>
      )}
      <DataTable
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        defaultSort={{ key: "date", direction: "asc" }}
        pagination={{ pageSize: 25 }}
        rowActions={(row) => (
          <>
            <IconButton icon={Pencil} label={`Edit ${row.name}`} size="sm"
              onClick={() => openEditor({ ...row, work_location_id: row.work_location_id || "" })} />
            <IconButton icon={Trash2} label={`Delete ${row.name}`} size="sm" variant="danger" onClick={() => remove(row)} />
          </>
        )}
        emptyState={{ icon: CalendarDays, title: `No holidays for ${year}`, text: "Add holidays one by one or import the year's list from Excel." }}
        caption={`Holidays ${year}`}
      />
      <HolidayFormModal editing={editing} setEditing={setEditing} locations={locations} error={formError} busy={busy}
        onSave={save} onClose={() => setEditing(null)} />
      {confirmDialog}
    </Card>
  );
};

export default HolidaySettings;
