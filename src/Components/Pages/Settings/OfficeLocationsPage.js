// Settings / Attendance / Office locations: geofences and office Wi-Fi for
// app attendance, plus the mobile punch validation rules.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Crosshair, MapPin, Pencil, Plus, Target, Trash2, Wifi } from "lucide-react";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import {
  Alert, Badge, Button, Card, DataTable, Drawer, FormField, Grid, IconButton, NumberInput, Page, PageHeader, Select,
  Skeleton, StatusPill, TextInput, Textarea, Toggle, useToast,
} from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { mobileAttendanceApiService as api } from "../../../services/mobileAttendanceApiService";
import { attendanceSettingsApiService } from "../../../services/attendanceSettingsApiService";
import { getLocation, getWifi, isNativeApp, normalizeBssid } from "../../../services/mobileAttendance/native";
import styles from "./OfficeLocationsPage.module.css";

const EMPTY = { name: "", work_location_id: null, latitude: "", longitude: "", radius_m: "100", bssids: "", active: true };

const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// "13.0418, 80.2341" or a Google Maps URL (".../@13.0418,80.2341,17z" or "?q=13.04,80.23").
export const parseCoordinates = (text) => {
  const m = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/.exec(String(text || ""));
  return m ? { latitude: m[1], longitude: m[2] } : null;
};

const toForm = (office) =>
  office
    ? {
        name: office.name,
        work_location_id: office.work_location_id,
        latitude: String(office.latitude),
        longitude: String(office.longitude),
        radius_m: String(office.radius_m),
        bssids: (office.wifi_bssids || []).join("\n"),
        active: office.active,
      }
    : EMPTY;

const OfficeForm = ({ office, locations, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(office));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const pasteCoordinates = (event) => {
    const parsed = parseCoordinates(event.clipboardData.getData("text"));
    if (parsed) {
      event.preventDefault();
      setForm((f) => ({ ...f, ...parsed }));
    }
  };

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const fix = await getLocation(20000);
      setForm((f) => ({ ...f, latitude: fix.latitude.toFixed(6), longitude: fix.longitude.toFixed(6) }));
      toast.success(`Location filled (accurate to about ${Math.round(fix.accuracy || 0)} m).`);
    } catch (err) {
      toast.error(err.message || "Location is unavailable.", "Could not get your location");
    } finally {
      setLocating(false);
    }
  };

  const useMyWifi = async () => {
    const wifi = await getWifi();
    const bssid = normalizeBssid(wifi.bssid);
    if (!bssid) {
      toast.error("Connect this phone to the office Wi-Fi and allow location access.", "No Wi-Fi BSSID");
      return;
    }
    setForm((f) => {
      const list = f.bssids.split(/\s+/).filter(Boolean);
      return list.includes(bssid) ? f : { ...f, bssids: [...list, bssid].join("\n") };
    });
    toast.success(`Added ${wifi.ssid || "Wi-Fi"} (${bssid}).`);
  };

  const save = async () => {
    const next = {};
    if (!form.name.trim()) next.name = "Enter a name.";
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (form.latitude === "" || Number.isNaN(lat) || lat < -90 || lat > 90) next.latitude = "Enter a latitude between -90 and 90.";
    if (form.longitude === "" || Number.isNaN(lng) || lng < -180 || lng > 180) next.longitude = "Enter a longitude between -180 and 180.";
    const radius = Number(form.radius_m);
    if (!Number.isInteger(radius) || radius < 10 || radius > 5000) next.radius_m = "Enter a radius from 10 to 5000 m.";
    const raw = form.bssids.split(/[\s,]+/).filter(Boolean);
    const bad = raw.filter((b) => !normalizeBssid(b));
    if (bad.length) next.bssids = `Not a Wi-Fi MAC address: ${bad.join(", ")}`;
    setErrors(next);
    if (Object.keys(next).length) return;
    const payload = {
      name: form.name.trim(),
      work_location_id: form.work_location_id || null,
      latitude: lat,
      longitude: lng,
      radius_m: radius,
      wifi_bssids: raw.map(normalizeBssid),
      active: form.active,
    };
    setSaving(true);
    try {
      const saved = office ? await api.updateOffice(office.id, payload) : await api.createOffice(payload);
      toast.success(`${saved.name} saved.`);
      onSaved();
    } catch (err) {
      toast.error(err.message || "Could not save the office.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={office ? `Edit ${office.name}` : "Add office location"}
      subtitle="Employees can mark attendance in the app only inside this radius or on this office's Wi-Fi."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>Save</Button>
        </>
      }
    >
      <div className={styles.form}>
        <FormField label="Name" required error={errors.name}>
          <TextInput data-autofocus value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. Main Door building" />
        </FormField>
        <FormField label="Work location" optional help="Employees of this location punch here. Leave blank for everyone.">
          <Select
            options={locations.map((l) => ({ value: l.id, label: l.name }))}
            value={form.work_location_id}
            onChange={set("work_location_id")}
            isClearable
            placeholder="All locations"
          />
        </FormField>
        <Grid columns={2}>
          <FormField label="Latitude" required error={errors.latitude} help="Paste “lat, lng” from Google Maps here.">
            <TextInput value={form.latitude} onPaste={pasteCoordinates} onChange={(e) => set("latitude")(e.target.value)} inputMode="decimal" />
          </FormField>
          <FormField label="Longitude" required error={errors.longitude}>
            <TextInput value={form.longitude} onPaste={pasteCoordinates} onChange={(e) => set("longitude")(e.target.value)} inputMode="decimal" />
          </FormField>
        </Grid>
        <div className={styles.inline}>
          <Button size="sm" iconLeft={Crosshair} loading={locating} onClick={useMyLocation}>Use my current location</Button>
          {form.latitude && form.longitude && (
            <Button size="sm" variant="link" href={mapsUrl(form.latitude, form.longitude)} target="_blank" rel="noreferrer">
              Check on map
            </Button>
          )}
        </div>
        <FormField label="Radius" required error={errors.radius_m} help="100 m suits most buildings; widen it if indoor GPS drifts.">
          <NumberInput value={form.radius_m} onChange={(e) => set("radius_m")(e.target.value)} suffix="m" min={10} max={5000} />
        </FormField>
        <FormField
          label="Office Wi-Fi BSSIDs"
          optional
          error={errors.bssids}
          help="Router MAC addresses, one per line. A phone on this Wi-Fi can punch even when indoor GPS is poor, and even when the internet is down."
        >
          <Textarea rows={3} value={form.bssids} onChange={(e) => set("bssids")(e.target.value)} placeholder="aa:bb:cc:dd:ee:ff" />
        </FormField>
        {isNativeApp() && (
          <div className={styles.inline}>
            <Button size="sm" iconLeft={Wifi} onClick={useMyWifi}>Use my current Wi-Fi</Button>
          </div>
        )}
        <Toggle checked={form.active} onChange={set("active")} label="Active" description="Inactive offices are ignored by the app." />
      </div>
    </Drawer>
  );
};

const RulesCard = () => {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getSettings().then(setForm).catch(() => setForm(null));
  }, []);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async () => {
    setSaving(true);
    try {
      const saved = await api.updateSettings({
        max_upload_age_days: Number(form.max_upload_age_days),
        max_accuracy_m: Number(form.max_accuracy_m),
        clock_tolerance_minutes: Number(form.clock_tolerance_minutes),
        allow_web_punch: Boolean(form.allow_web_punch),
      });
      setForm(saved);
      toast.success("Mobile punch rules saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the rules.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Mobile punch rules"
      subtitle="Punches that break a rule are kept and sent to HR for review (Attendance / Mobile punches)."
      footer={<Button variant="primary" size="sm" loading={saving} disabled={!form} onClick={save}>Save rules</Button>}
    >
      {!form ? (
        <Skeleton lines={3} />
      ) : (
        <div className={styles.form}>
          <Grid min={200}>
            <FormField label="GPS accuracy limit" help="Worse accuracy is flagged unless on office Wi-Fi.">
              <NumberInput value={form.max_accuracy_m} onChange={set("max_accuracy_m")} suffix="m" min={10} />
            </FormField>
            <FormField label="Upload within" help="Offline punches uploaded later are flagged.">
              <NumberInput value={form.max_upload_age_days} onChange={set("max_upload_age_days")} suffix="days" min={1} />
            </FormField>
            <FormField label="Clock tolerance" help="Phone clock drift allowed against server time.">
              <NumberInput value={form.clock_tolerance_minutes} onChange={set("clock_tolerance_minutes")} suffix="min" min={1} />
            </FormField>
          </Grid>
          <Toggle
            checked={Boolean(form.allow_web_punch)}
            onChange={(v) => setForm((f) => ({ ...f, allow_web_punch: v }))}
            label="Allow marking attendance from a browser"
            description="Browser punches cannot detect fake locations, so every one goes to HR for review."
          />
        </div>
      )}
    </Card>
  );
};

const RESULT_TONES = { ACCEPTED: "success", FLAGGED: "warning", REJECTED: "danger" };

const TestLocationCard = ({ hasOffices }) => {
  const toast = useToast();
  const { employees = [] } = useEmployees() || {};
  const [point, setPoint] = useState({ latitude: "", longitude: "", accuracy: "", bssid: "", employeeId: null });
  const [result, setResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [locating, setLocating] = useState(false);
  const set = (field) => (value) => setPoint((p) => ({ ...p, [field]: value }));
  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: e.id, label: `${e.firstName || ""} ${e.lastName || ""}`.trim() + (e.employeeId ? ` (${e.employeeId})` : "") })),
    [employees]
  );

  const pasteCoordinates = (event) => {
    const parsed = parseCoordinates(event.clipboardData.getData("text"));
    if (parsed) {
      event.preventDefault();
      setPoint((p) => ({ ...p, ...parsed }));
    }
  };

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const fix = await getLocation(20000);
      setPoint((p) => ({
        ...p,
        latitude: fix.latitude.toFixed(6),
        longitude: fix.longitude.toFixed(6),
        accuracy: fix.accuracy ? String(Math.round(fix.accuracy)) : p.accuracy,
      }));
    } catch (err) {
      toast.error(err.message || "Location is unavailable.", "Could not get your location");
    } finally {
      setLocating(false);
    }
  };

  const run = async () => {
    const lat = Number(point.latitude);
    const lng = Number(point.longitude);
    if (point.latitude === "" || point.longitude === "" || Number.isNaN(lat) || Number.isNaN(lng)) {
      toast.error("Enter a latitude and longitude, or paste “lat, lng” from Google Maps.", "Location needed");
      return;
    }
    setTesting(true);
    try {
      setResult(await api.testLocation({
        latitude: lat,
        longitude: lng,
        accuracy_m: point.accuracy === "" ? null : Number(point.accuracy),
        wifi_bssid: normalizeBssid(point.bssid) || null,
        employee_id: point.employeeId || null,
      }));
    } catch (err) {
      toast.error(err.message || "Could not test the location.", "Test failed");
    } finally {
      setTesting(false);
    }
  };

  const columns = [
    { key: "name", header: "Office", render: (o) => (
      <div className={styles.stack}>
        <strong>{o.name}</strong>
        <span className={styles.muted}>{o.work_location_name || "All locations"}</span>
      </div>
    ) },
    { key: "distance_m", header: "Distance", align: "right", render: (o) => `${Math.round(o.distance_m)} m` },
    { key: "radius_m", header: "Radius", align: "right", render: (o) => `${o.radius_m} m` },
    { key: "inside", header: "Inside radius", render: (o) => <Badge tone={o.inside ? "success" : "neutral"}>{o.inside ? "Inside" : "Outside"}</Badge> },
    ...(result?.employee_name ? [{ key: "applies", header: "For this employee", render: (o) =>
      o.applies_to_employee ? "Applies" : <span className={styles.muted}>Other work location</span> }] : []),
  ];

  return (
    <Card
      title="Test a location"
      subtitle="Check what the app would decide at a point, without saving a punch. Paste coordinates from Google Maps or use this device's location."
      footer={<Button variant="primary" size="sm" iconLeft={Target} loading={testing} disabled={!hasOffices} onClick={run}>Test location</Button>}
    >
      <div className={styles.form}>
        <Grid min={180}>
          <FormField label="Latitude" help="Paste “lat, lng” here.">
            <TextInput value={point.latitude} onPaste={pasteCoordinates} onChange={(e) => set("latitude")(e.target.value)} inputMode="decimal" />
          </FormField>
          <FormField label="Longitude">
            <TextInput value={point.longitude} onPaste={pasteCoordinates} onChange={(e) => set("longitude")(e.target.value)} inputMode="decimal" />
          </FormField>
          <FormField label="GPS accuracy" optional help="Defaults to 10 m.">
            <NumberInput value={point.accuracy} onChange={(e) => set("accuracy")(e.target.value)} suffix="m" min={0} />
          </FormField>
        </Grid>
        <Grid min={220}>
          <FormField label="Employee" optional help="Shows the result that employee's punch would get.">
            <Select isClearable options={employeeOptions} value={point.employeeId} onChange={set("employeeId")} placeholder="Any employee" />
          </FormField>
          <FormField label="Connected Wi-Fi BSSID" optional>
            <TextInput value={point.bssid} onChange={(e) => set("bssid")(e.target.value)} placeholder="aa:bb:cc:dd:ee:ff" />
          </FormField>
        </Grid>
        <div className={styles.inline}>
          <Button size="sm" iconLeft={Crosshair} loading={locating} onClick={useMyLocation}>Use my current location</Button>
          {point.latitude && point.longitude && (
            <Button size="sm" variant="link" href={mapsUrl(point.latitude, point.longitude)} target="_blank" rel="noreferrer">
              Check on map
            </Button>
          )}
        </div>
        {result && (
          <>
            {result.status && (
              <Alert tone={RESULT_TONES[result.status] || "info"} title={`${result.employee_name}: ${result.status.toLowerCase()}`}>
                {result.reason || "Inside an office radius with good accuracy. The punch would count straight away."}
              </Alert>
            )}
            <DataTable columns={columns} rows={result.offices} rowKey="id" caption="Distance to each office" />
          </>
        )}
      </div>
    </Card>
  );
};

const OfficeLocationsPage = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [rows, setRows] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(undefined);

  const load = useCallback(() => {
    setLoading(true);
    return api
      .listOffices()
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load office locations."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    attendanceSettingsApiService.listWorkLocations().then((data) => setLocations(data || [])).catch(() => {});
  }, [load]);

  const remove = async (office) => {
    const ok = await confirm({
      title: `Delete ${office.name}?`,
      message: "Employees can no longer mark attendance here. Past punches keep their record.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteOffice(office.id);
      toast.success(`${office.name} deleted.`);
      load();
    } catch (err) {
      toast.error(err.message || "Could not delete.", "Not deleted");
    }
  };

  const columns = [
    {
      key: "name",
      header: "Office",
      sortable: true,
      render: (o) => (
        <div className={styles.stack}>
          <strong>{o.name}</strong>
          <span className={styles.muted}>{o.work_location_name || "All locations"}</span>
        </div>
      ),
    },
    {
      key: "coords",
      header: "Location",
      render: (o) => (
        <a href={mapsUrl(o.latitude, o.longitude)} target="_blank" rel="noreferrer" className={styles.mapLink}>
          <MapPin size={14} /> {Number(o.latitude).toFixed(5)}, {Number(o.longitude).toFixed(5)}
        </a>
      ),
    },
    { key: "radius_m", header: "Radius", align: "right", render: (o) => `${o.radius_m} m` },
    {
      key: "wifi",
      header: "Office Wi-Fi",
      render: (o) =>
        o.wifi_bssids?.length ? <Badge tone="info" icon={Wifi}>{o.wifi_bssids.length} BSSID{o.wifi_bssids.length > 1 ? "s" : ""}</Badge> : "-",
    },
    { key: "active", header: "Status", render: (o) => <StatusPill status={o.active ? "Active" : "Inactive"} /> },
  ];

  return (
    <Page>
      <PageHeader
        title="Office locations"
        subtitle="Where employees may mark attendance from the Staunch HRMS app: a GPS radius around each office, or the office Wi-Fi."
        actions={<Button variant="primary" iconLeft={Plus} onClick={() => setEditing(null)}>Add office</Button>}
      />
      {error && <Alert tone="danger" title="Office locations could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          rowActions={(o) => (
            <>
              <IconButton icon={Pencil} label={`Edit ${o.name}`} size="sm" onClick={() => setEditing(o)} />
              <IconButton icon={Trash2} label={`Delete ${o.name}`} size="sm" onClick={() => remove(o)} />
            </>
          )}
          emptyState={{
            icon: Building2,
            title: "No office locations yet",
            text: "Add each office building so employees can mark attendance from their phones.",
          }}
          caption="Office locations"
        />
      </Card>
      <TestLocationCard hasOffices={rows.some((o) => o.active)} />
      <RulesCard />
      {editing !== undefined && (
        <OfficeForm
          office={editing}
          locations={locations}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            load();
          }}
        />
      )}
      {confirmDialog}
    </Page>
  );
};

export default OfficeLocationsPage;
