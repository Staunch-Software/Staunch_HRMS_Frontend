// Mark attendance from the phone: geofence + office Wi-Fi check on the
// device (works offline), trusted time, and an offline queue that uploads by
// itself. The server re-validates every punch.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CloudUpload, LogIn, LogOut, MapPin, RefreshCw, Smartphone, Wifi } from "lucide-react";
import styles from "./MarkAttendancePage.module.css";
import { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import SegmentedControl from "../../ui/SegmentedControl";
import Skeleton from "../../ui/Skeleton";
import { StatusPill } from "../../ui/Badge";
import { formatTime } from "../../ui/format";
import { getStoredUser } from "../../services/authService";
import { ensureRegistered, loadConfig, trustedNow } from "../../services/mobileAttendance/client";
import { enqueuePunch, flushQueue, isOnline, readQueue, subscribeQueue } from "../../services/mobileAttendance/queue";
import {
  getLocation, getWifi, haversineM, isNativeApp, newUuid, normalizeBssid, watchLocation,
} from "../../services/mobileAttendance/native";

const STATUS_LABEL = { queued: "Waiting to upload", accepted: "Accepted", flagged: "With HR for review", rejected: "Rejected", error: "Not uploaded" };
const STATUS_TONE = { queued: "info", accepted: "success", flagged: "warning", rejected: "danger", error: "danger" };

const nearestOffice = (offices, point) => {
  if (!point || !offices?.length) return null;
  return offices.reduce((best, office) => {
    const distance = haversineM(point.latitude, point.longitude, office.latitude, office.longitude);
    return !best || distance < best.distance ? { office, distance } : best;
  }, null);
};

const wifiOffice = (offices, bssid) => (bssid ? (offices || []).find((o) => (o.wifi_bssids || []).includes(bssid)) : null);

// Device-side gate: on office Wi-Fi, or a GPS fix inside an office radius.
const checkLocation = (offices, fix, bssid) => {
  const onWifi = wifiOffice(offices, bssid);
  if (onWifi) return { ok: true, office: onWifi };
  const near = nearestOffice(offices, fix);
  if (!near) return { ok: false, reason: "No office location is set up for you. Contact HR." };
  if (near.distance > near.office.radius_m) {
    return {
      ok: false,
      reason: `You are ${Math.round(near.distance)} m from ${near.office.name}, outside its ${near.office.radius_m} m radius.`,
    };
  }
  return { ok: true, office: near.office, distance: near.distance };
};

const todayKey = () => new Date().toDateString();

const MarkAttendancePage = () => {
  const native = isNativeApp();
  const employeeId = getStoredUser()?.employee_id ?? null;
  const [config, setConfig] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [position, setPosition] = useState(null);
  const [wifi, setWifi] = useState(null);
  const [queue, setQueue] = useState([]);
  const [punchType, setPunchType] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const refresh = useCallback(async () => {
    if (native) {
      try {
        await ensureRegistered();
        setRegisterError("");
      } catch (err) {
        if (err.status) setRegisterError(err.message);
      }
    }
    try {
      setConfig(await loadConfig());
      setLoadError("");
    } catch (err) {
      setLoadError(err.message || "Could not load your office locations.");
    }
    flushQueue();
  }, [native]);

  useEffect(() => {
    refresh();
    readQueue().then(setQueue);
    return subscribeQueue(setQueue);
  }, [refresh]);

  useEffect(() => {
    let stop = () => {};
    let alive = true;
    watchLocation((p) => alive && setPosition(p)).then((fn) => {
      if (alive) stop = fn;
      else fn();
    });
    const pollWifi = () => getWifi().then((w) => alive && setWifi(w));
    pollWifi();
    const timer = native ? setInterval(pollWifi, 15000) : null;
    return () => {
      alive = false;
      stop();
      if (timer) clearInterval(timer);
    };
  }, [native]);

  const mine = useMemo(
    () => queue.filter((i) => i.employee_id === employeeId).slice().reverse(),
    [queue, employeeId]
  );

  const suggestedType = useMemo(() => {
    const today = mine.find(
      (i) => new Date(i.payload.device_time).toDateString() === todayKey() && i.status !== "rejected" && i.status !== "error"
    );
    if (today) return today.payload.punch_type === "IN" ? "OUT" : "IN";
    if (config?.today?.punch_in && !config?.today?.punch_out) return "OUT";
    return "IN";
  }, [mine, config]);
  const type = punchType || suggestedType;

  const offices = config?.offices || [];
  const bssid = normalizeBssid(wifi?.bssid);
  const onWifi = wifiOffice(offices, bssid);
  const near = nearestOffice(offices, position);
  const inside = Boolean(onWifi) || (near && near.distance <= near.office.radius_m);
  const queuedCount = mine.filter((i) => i.status === "queued").length;

  const punch = async () => {
    setBusy(true);
    setMessage(null);
    try {
      let cfg = config;
      if (await isOnline()) {
        try {
          cfg = await loadConfig({ timeoutMs: 6000 });
          setConfig(cfg);
        } catch (e) {
          // Keep the cached config; the punch is queued below.
        }
      }
      if (!cfg) throw new Error("Office locations are not loaded yet. Connect to the internet once and try again.");
      const fix = await getLocation().catch((err) => {
        if (bssid && wifiOffice(cfg.offices, bssid)) return null;
        throw err;
      });
      const currentWifi = await getWifi();
      const currentBssid = normalizeBssid(currentWifi.bssid);
      const check = checkLocation(cfg.offices, fix, currentBssid);
      if (!check.ok) {
        setMessage({ tone: "danger", title: "Not at the office", text: check.reason });
        return;
      }
      const time = await trustedNow(cfg.rules?.clock_tolerance_minutes ?? 5);
      const payload = {
        client_uuid: newUuid(),
        punch_type: type,
        device_time: new Date(time.deviceMs).toISOString(),
        trusted_time: time.trustedMs ? new Date(time.trustedMs).toISOString() : null,
        latitude: fix ? fix.latitude : null,
        longitude: fix ? fix.longitude : null,
        accuracy_m: fix && fix.accuracy != null ? fix.accuracy : null,
        is_mock: Boolean(fix && fix.isMock),
        clock_suspect: time.suspect,
        wifi_bssid: currentBssid,
        captured_offline: !(await isOnline()),
      };
      await enqueuePunch(employeeId, payload);
      const items = await flushQueue();
      const item = items.find((i) => i.client_uuid === payload.client_uuid) || { status: "queued" };
      const verb = type === "IN" ? "Checked in" : "Checked out";
      const at = formatTime(time.trustedMs || time.deviceMs);
      if (item.status === "accepted") setMessage({ tone: "success", title: `${verb} at ${at}`, text: item.result?.office_name });
      else if (item.status === "flagged")
        setMessage({ tone: "warning", title: `${verb} at ${at}, sent to HR for review`, text: item.result?.reason });
      else if (item.status === "rejected") setMessage({ tone: "danger", title: "Punch rejected", text: item.result?.reason });
      else if (item.status === "error") setMessage({ tone: "danger", title: "Punch not accepted", text: item.error });
      else
        setMessage({
          tone: "info",
          title: `${verb} at ${at}, saved on this phone`,
          text: "It uploads automatically when the phone is back online.",
        });
      setPunchType(null);
      if (item.status === "accepted") loadConfig({ timeoutMs: 6000 }).then(setConfig).catch(() => {});
    } catch (err) {
      setMessage({ tone: "danger", title: "Could not mark attendance", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (!native && config && !config.rules?.allow_web_punch) {
    return (
      <Page>
        <Card>
          <EmptyState
            icon={Smartphone}
            title="Use the mobile app"
            text="Attendance is marked from the Staunch HRMS app on your phone, inside the office. A browser cannot verify your location."
          />
        </Card>
      </Page>
    );
  }

  let locationLine;
  if (onWifi) locationLine = <><Wifi size={16} /> On {onWifi.name} Wi-Fi</>;
  else if (near)
    locationLine = (
      <>
        <MapPin size={16} /> {Math.round(near.distance)} m from {near.office.name}
        {position?.accuracy ? ` (GPS ±${Math.round(position.accuracy)} m)` : ""}
      </>
    );
  else locationLine = <><MapPin size={16} /> Finding your location...</>;

  return (
    <Page>
      {loadError && !config && (
        <Alert tone="danger" title="Could not load your office locations" action={<Button size="sm" onClick={refresh}>Retry</Button>}>
          {loadError}
        </Alert>
      )}
      {config?.offline && (
        <Alert tone="warning" title="You are offline">
          Using the office locations saved on this phone. Punches are kept here and upload automatically.
        </Alert>
      )}
      {registerError && <Alert tone="danger" title="This phone is not registered">{registerError}</Alert>}
      {config && !offices.length && (
        <Alert tone="warning" title="No office location">No office location is set up for you yet. Contact HR.</Alert>
      )}

      <Card>
        {!config && !loadError ? (
          <Skeleton variant="rect" height={260} />
        ) : (
          <div className={styles.panel}>
            <div className={`${styles.where} ${inside ? styles.inside : styles.outside}`}>{locationLine}</div>
            <SegmentedControl
              ariaLabel="Punch type"
              value={type}
              onChange={setPunchType}
              options={[{ value: "IN", label: "Check in", icon: LogIn }, { value: "OUT", label: "Check out", icon: LogOut }]}
            />
            <button
              type="button"
              className={`${styles.punchButton} ${type === "OUT" ? styles.out : ""}`}
              onClick={punch}
              disabled={busy || !config || !offices.length}
            >
              {type === "IN" ? <LogIn size={36} /> : <LogOut size={36} />}
              <span>{busy ? "Checking location..." : type === "IN" ? "Check in" : "Check out"}</span>
            </button>
            <div className={styles.today}>
              <span>Today in <strong>{formatTime(config?.today?.punch_in)}</strong></span>
              <span>Out <strong>{formatTime(config?.today?.punch_out)}</strong></span>
            </div>
            {message && (
              <Alert tone={message.tone} title={message.title} onClose={() => setMessage(null)}>
                {message.text}
              </Alert>
            )}
          </div>
        )}
      </Card>

      <Card
        title="Punches on this phone"
        subtitle={queuedCount ? `${queuedCount} waiting to upload` : "All uploaded"}
        actions={
          <Button size="sm" iconLeft={queuedCount ? CloudUpload : RefreshCw} onClick={refresh}>
            {queuedCount ? "Upload now" : "Refresh"}
          </Button>
        }
        padding="none"
      >
        {mine.length ? (
          <ul className={styles.list}>
            {mine.slice(0, 20).map((item) => (
              <li key={item.client_uuid} className={styles.item}>
                <div className={styles.itemMain}>
                  <strong>{item.payload.punch_type === "IN" ? "Check in" : "Check out"}</strong>
                  <span className={styles.meta}>
                    {new Date(item.payload.trusted_time || item.payload.device_time).toLocaleString("en-IN", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                    {item.result?.office_name ? ` · ${item.result.office_name}` : ""}
                  </span>
                  {(item.result?.reason || item.error) && item.status !== "accepted" && (
                    <span className={styles.reason}>{item.result?.reason || item.error}</span>
                  )}
                </div>
                <StatusPill status={item.status} label={STATUS_LABEL[item.status]} tone={STATUS_TONE[item.status]} size="sm" />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon={Smartphone} title="No punches yet" text="Your check-ins from this phone appear here." />
        )}
      </Card>
    </Page>
  );
};

export default MarkAttendancePage;
