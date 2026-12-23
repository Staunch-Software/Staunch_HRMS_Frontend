import React, { useCallback, useEffect, useState } from "react";
import { Ban, CalendarDays, CalendarPlus, Clock, Fingerprint, House } from "lucide-react";
import styles from "./Portal.module.css";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Tabs from "../../ui/Tabs";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import Modal from "../../ui/Modal";
import DataTable from "../../ui/DataTable";
import { useToast } from "../../ui/Toast";
import { RequestStatusCell, isPending } from "./PortalLeaveShared";
import { describeLeaveRange, formatDate, formatDays, formatTime, leaveApiService } from "../../services/leaveApiService";
import { describeWfhRange, wfhApiService } from "../../services/wfhApiService";
import { appliedLabel, describeMissedPunch, describePunchTimes, regularizationApiService } from "../../services/regularizationApiService";

const reason = (r) => <span className={styles.reason} title={r.reason || undefined}>{r.reason || "-"}</span>;

const LEAVE_COLUMNS = [
  { key: "leave_type_name", header: "Type", render: (r) => <span className={styles.name}>{r.leave_type_name}</span> },
  { key: "dates", header: "Dates", minWidth: 170,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describeLeaveRange(r)}</span>
        <span className={styles.muted}>Applied {formatDate(r.created_at)}</span>
      </span>
    ) },
  { key: "days", header: "Days", align: "right", render: (r) => formatDays(r.days) },
  { key: "reason", header: "Reason", render: reason },
  { key: "status", header: "Status", minWidth: 160, render: (r) => <RequestStatusCell row={r} /> },
];

const PERMISSION_COLUMNS = [
  { key: "date", header: "Date", render: (r) => formatDate(r.date) },
  { key: "time", header: "Time", render: (r) => `${formatTime(r.from_time)} - ${formatTime(r.to_time)}` },
  { key: "minutes", header: "Minutes", align: "right" },
  { key: "reason", header: "Reason", render: reason },
  { key: "status", header: "Status", minWidth: 160, render: (r) => <RequestStatusCell row={r} /> },
];

const WFH_COLUMNS = [
  { key: "dates", header: "Dates", minWidth: 170,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describeWfhRange(r)}</span>
        <span className={styles.muted}>Applied {formatDate(r.created_at)}</span>
      </span>
    ) },
  { key: "days", header: "Days", align: "right", render: (r) => formatDays(r.days) },
  { key: "reason", header: "Reason", render: reason },
  { key: "status", header: "Status", minWidth: 160, render: (r) => <RequestStatusCell row={r} /> },
];

const PUNCH_COLUMNS = [
  { key: "date", header: "Date", render: (r) => formatDate(r.date) },
  { key: "times", header: "Requested", minWidth: 140,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describePunchTimes(r)}</span>
        {appliedLabel(r) && <span className={styles.muted}>{appliedLabel(r)}</span>}
      </span>
    ) },
  { key: "reason", header: "Reason", render: (r) => r.reason_label + (r.reason ? `: ${r.reason}` : "") },
  { key: "status", header: "Status", minWidth: 160, render: (r) => <RequestStatusCell row={r} /> },
];

const VIEWS = {
  leave: { columns: LEAVE_COLUMNS, icon: CalendarDays, empty: "No leave requests yet", to: "/portal/apply-leave",
    action: "Apply leave", caption: "My leave requests" },
  permission: { columns: PERMISSION_COLUMNS, icon: Clock, empty: "No permission requests yet", to: "/portal/apply-permission",
    action: "Apply permission", caption: "My permission requests" },
  wfh: { columns: WFH_COLUMNS, icon: House, empty: "No WFH requests yet", to: "/portal/apply-wfh",
    action: "Request WFH", caption: "My WFH requests" },
  punch: { columns: PUNCH_COLUMNS, icon: Fingerprint, empty: "No missed-punch requests yet", to: "/portal/missed-punch",
    action: "Request missed punch", caption: "My missed-punch requests" },
};

const describeRequest = ({ kind, row }) => {
  if (kind === "leave") return `${row.leave_type_name}, ${describeLeaveRange(row)}`;
  if (kind === "wfh") return `Work from home, ${describeWfhRange(row)}`;
  if (kind === "punch") return `Missed punch on ${describeMissedPunch(row)}`;
  return `Permission on ${formatDate(row.date)}, ${formatTime(row.from_time)} - ${formatTime(row.to_time)}`;
};

const MyRequestsPage = () => {
  const toast = useToast();
  const [tab, setTab] = useState("leave");
  const [leaveRows, setLeaveRows] = useState([]);
  const [permissionRows, setPermissionRows] = useState([]);
  const [wfhRows, setWfhRows] = useState([]);
  const [punchRows, setPunchRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([
      leaveApiService.me.leaveApplications(), leaveApiService.me.permissions(), wfhApiService.me.list(),
      regularizationApiService.me.list(),
    ])
      .then(([leaves, permissions, wfh, punches]) => {
        setLeaveRows(leaves || []);
        setPermissionRows(permissions || []);
        setWfhRows(wfh || []);
        setPunchRows(punches || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load your requests."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async () => {
    const { kind, row } = confirm;
    setBusyId(`${kind}-${row.id}`);
    setError("");
    try {
      if (kind === "leave") await leaveApiService.me.cancelLeave(row.id);
      else if (kind === "wfh") await wfhApiService.me.cancel(row.id);
      else if (kind === "punch") await regularizationApiService.me.cancel(row.id);
      else await leaveApiService.me.cancelPermission(row.id);
      toast.success("Request cancelled.");
      await load();
    } catch (err) {
      setError(err.message || "Could not cancel the request.");
    } finally {
      setBusyId(null);
      setConfirm(null);
    }
  };

  const view = VIEWS[tab];
  const rows = { leave: leaveRows, permission: permissionRows, wfh: wfhRows, punch: punchRows }[tab];
  return (
    <Page>
      <PageHeader
        subtitle="Pending requests can be cancelled here. To cancel an approved leave or WFH, contact HR."
        actions={<Button variant="primary" iconLeft={CalendarPlus} to="/portal/apply-leave">Apply leave</Button>}
      />
      {error && <Alert tone="danger">{error}</Alert>}
      <Tabs
        ariaLabel="Request type"
        value={tab}
        onChange={setTab}
        items={[
          { value: "leave", label: "Leave", icon: CalendarDays, count: leaveRows.length },
          { value: "permission", label: "Permissions", icon: Clock, count: permissionRows.length },
          { value: "wfh", label: "Work from home", icon: House, count: wfhRows.length },
          { value: "punch", label: "Missed punches", icon: Fingerprint, count: punchRows.length },
        ]}
      />
      <Card padding="none">
        <DataTable stackOnMobile
          columns={view.columns}
          rows={rows}
          loading={loading}
          pagination
          emptyState={{
            icon: view.icon,
            title: view.empty,
            action: <Button size="sm" to={view.to}>{view.action}</Button>,
          }}
          rowActions={(row) =>
            isPending(row) ? (
              <Button size="sm" variant="ghost" iconLeft={Ban} disabled={busyId === `${tab}-${row.id}`}
                onClick={() => setConfirm({ kind: tab, row })}>
                Cancel
              </Button>
            ) : null
          }
          caption={view.caption}
        />
      </Card>
      <Modal open={Boolean(confirm)} size="sm" title="Cancel this request?" onClose={() => !busyId && setConfirm(null)}
        closeOnOverlay={!busyId} closeOnEsc={!busyId}
        footer={
          <>
            <Button onClick={() => setConfirm(null)} disabled={Boolean(busyId)}>Keep it</Button>
            <Button variant="danger" loading={Boolean(busyId)} onClick={cancel}>Cancel request</Button>
          </>
        }>
        {confirm && <p className={styles.muted}>{describeRequest(confirm)}</p>}
      </Modal>
    </Page>
  );
};

export default MyRequestsPage;
