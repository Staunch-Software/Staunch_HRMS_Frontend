// AttendanceSettingsContent.js - attendance policy, location overrides, holidays, Saturday off and devices.
import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Page, PageHeader, Skeleton, Tabs, useToast } from "../../../ui";
import { StickyActions } from "../../Shared/FormLayout";
import { attendanceSettingsApiService as api } from "../../../services/attendanceSettingsApiService";
import PolicyFields from "./AttendancePolicyFields";
import AttendanceOverrides from "./AttendanceOverrides";
import HolidaySettings from "./HolidaySettings";
import SaturdayOffSettings from "./SaturdayOffSettings";
import { DeviceSettings, RecomputeAttendance } from "./AttendanceDeviceSettings";
import { toForm, toPayload } from "./attendancePolicy";
import styles from "./AttendanceSettings.module.css";

const TABS = [
  { value: "policy", label: "Policy" },
  { value: "overrides", label: "Location overrides" },
  { value: "holidays", label: "Holidays" },
  { value: "saturday-off", label: "Saturday off" },
  { value: "devices", label: "Devices" },
];

const AttendanceSettingsContent = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === searchParams.get("tab")) ? searchParams.get("tab") : "policy";
  const [bundle, setBundle] = useState(null);
  const [form, setForm] = useState(null);
  const [locations, setLocations] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      api
        .getPolicy()
        .then((data) => {
          setBundle(data);
          setForm(toForm(data.default));
          setError("");
        })
        .catch((err) => setError(err.message || "Failed to load attendance settings.")),
    []
  );

  useEffect(() => {
    load();
    api.listWorkLocations().then((rows) => setLocations(rows || [])).catch(() => {});
  }, [load]);

  const saveDefault = async () => {
    setSaving(true);
    try {
      const saved = await api.updateDefaultPolicy(toPayload(form));
      setBundle((b) => ({ ...b, default: saved }));
      setForm(toForm(saved));
      toast.success("Attendance policy saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the policy.", "Policy not saved");
    } finally {
      setSaving(false);
    }
  };

  const overrideCount = bundle?.overrides?.length;
  const tabs = TABS.map((t) => (t.value === "overrides" && overrideCount ? { ...t, count: overrideCount } : t));

  let body;
  if (!form) {
    body = !error && (
      <div className={styles.stack}>
        <Card><Skeleton lines={4} /></Card>
        <Card><Skeleton lines={3} /></Card>
      </div>
    );
  } else if (tab === "policy") {
    body = (
      <div className={styles.stack}>
        <PolicyFields form={form} setForm={setForm} showLeaveRules />
        <StickyActions start="Default policy for every location without an override.">
          <Button onClick={() => setForm(toForm(bundle.default))} disabled={saving}>Discard changes</Button>
          <Button variant="primary" onClick={saveDefault} loading={saving}>{saving ? "Saving..." : "Save policy"}</Button>
        </StickyActions>
      </div>
    );
  } else if (tab === "overrides") {
    body = <AttendanceOverrides bundle={bundle} locations={locations} onChanged={load} />;
  } else if (tab === "holidays") {
    body = <HolidaySettings locations={locations} />;
  } else if (tab === "saturday-off") {
    body = <SaturdayOffSettings locations={locations} mode={bundle.default.saturday_off_mode} />;
  } else {
    body = (
      <div className={styles.stack}>
        <DeviceSettings />
        <RecomputeAttendance />
      </div>
    );
  }

  return (
    <Page>
      <PageHeader subtitle="Company attendance policy (default for every location). Attendance processing and leave applications use these values." />
      <Tabs items={tabs} value={tab} ariaLabel="Attendance settings sections"
        onChange={(value) => setSearchParams(value === "policy" ? {} : { tab: value }, { replace: true })} />
      {error && (
        <Alert tone="danger" title="Attendance settings could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {body}
    </Page>
  );
};

export default AttendanceSettingsContent;
