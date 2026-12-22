import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, CheckCircle2, Clock, Fingerprint, House, X } from "lucide-react";
import styles from "./Portal.module.css";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import IconButton from "../../ui/IconButton";
import DataTable from "../../ui/DataTable";
import { useToast } from "../../ui/Toast";
import DecisionModal from "./DecisionModal";
import AppointmentApprovalCard from "./AppointmentApprovalCard";
import { isModuleOff, useSite } from "../../services/siteService";
import { describeLeaveRange, formatDate, formatDays, formatTime, leaveApiService } from "../../services/leaveApiService";
import { describeWfhRange, wfhApiService } from "../../services/wfhApiService";
import { appliedLabel, describePunchTimes, regularizationApiService } from "../../services/regularizationApiService";

const person = { key: "employee", header: "Employee", minWidth: 160,
  render: (r) => (
    <span className={styles.stack}>
      <span className={styles.name}>{r.employee_name}</span>
      <span className={styles.muted}>{r.employee_code}</span>
    </span>
  ) };
const reason = { key: "reason", header: "Reason", render: (r) => <span className={styles.reason} title={r.reason || undefined}>{r.reason || "-"}</span> };

const LEAVE_COLUMNS = [
  person,
  { key: "leave_type_name", header: "Type" },
  { key: "dates", header: "Dates", minWidth: 170,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describeLeaveRange(r)}</span>
        <span className={styles.muted}>Applied {formatDate(r.created_at)}</span>
      </span>
    ) },
  { key: "days", header: "Days", align: "right", render: (r) => formatDays(r.days) },
  reason,
];

const PERMISSION_COLUMNS = [
  person,
  { key: "date", header: "Date", render: (r) => formatDate(r.date) },
  { key: "time", header: "Time", render: (r) => `${formatTime(r.from_time)} - ${formatTime(r.to_time)}` },
  { key: "minutes", header: "Minutes", align: "right" },
  reason,
];

const WFH_COLUMNS = [
  person,
  { key: "dates", header: "Dates", minWidth: 170,
    render: (r) => (
      <span className={styles.stack}>
        <span>{describeWfhRange(r)}</span>
        <span className={styles.muted}>Applied {formatDate(r.created_at)}</span>
      </span>
    ) },
  { key: "days", header: "Days", align: "right", render: (r) => formatDays(r.days) },
  reason,
];

const PUNCH_COLUMNS = [
  person,
  { key: "date", header: "Date", render: (r) => formatDate(r.date) },
  { key: "times", header: "Missing punch", render: (r) => describePunchTimes(r) },
  { key: "reason", header: "Reason", minWidth: 160,
    render: (r) => (
      <span className={styles.stack}>
        <span>{r.reason_label}</span>
        {r.reason && <span className={styles.muted}>{r.reason}</span>}
        {appliedLabel(r) && <span className={styles.muted}>{appliedLabel(r)}</span>}
      </span>
    ) },
];

const EMPTY_INBOX = { leave: [], permissions: [], wfh: [], regularizations: [] };

const TeamApprovalsPage = () => {
  const toast = useToast();
  const site = useSite();
  const [inbox, setInbox] = useState(EMPTY_INBOX);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decision, setDecision] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return leaveApiService.me
      .approvals()
      .then((data) => {
        setInbox({ ...EMPTY_INBOX, ...(data || {}) });
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load pending approvals."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Called by the modal; errors are shown in the modal and the request stays open.
  const decide = async (comment) => {
    const { kind, row, approve } = decision;
    let result;
    if (kind === "leave") result = await leaveApiService.me.decideLeave(row.id, approve, comment);
    else if (kind === "wfh") result = await wfhApiService.me.decide(row.id, approve, comment);
    else if (kind === "regularization") result = await regularizationApiService.me.decide(row.id, approve, comment);
    else result = await leaveApiService.me.decidePermission(row.id, approve, comment);
    setDecision(null);
    const next = result?.status === "PENDING_HR" ? " It now goes to HR." : "";
    toast.success(`${approve ? "Approved" : "Rejected"} the request from ${row.employee_name}.${next}`);
    await load();
  };

  const actions = (kind) => (row) => (
    <>
      <Button size="sm" variant="soft" iconLeft={Check} onClick={() => setDecision({ kind, row, approve: true })}>Approve</Button>
      <IconButton size="sm" icon={X} label="Reject" className={styles.reject} onClick={() => setDecision({ kind, row, approve: false })} />
    </>
  );

  const empty = (what) => ({ icon: CheckCircle2, title: "All caught up", text: `No ${what} requests waiting for you.` });

  return (
    <Page>
      <PageHeader subtitle="Leave, permission, work-from-home and missed-punch requests from the departments you manage. After your approval HR gives the final approval, unless the approval workflow makes your approval final." />
      {error && <Alert tone="danger">{error}</Alert>}
      {!isModuleOff("payroll", site) && <AppointmentApprovalCard />}
      <Card padding="none" title="Leave" subtitle={loading ? "Loading..." : `${inbox.leave.length} waiting for you`}
        actions={<CalendarDays className={styles.cardIcon} aria-hidden="true" />}>
        <DataTable columns={LEAVE_COLUMNS} rows={inbox.leave} loading={loading} skeletonRows={3}
          emptyState={empty("leave")} rowActions={actions("leave")} caption="Leave requests waiting for you" />
      </Card>
      <Card padding="none" title="Permissions" subtitle={loading ? "Loading..." : `${inbox.permissions.length} waiting for you`}
        actions={<Clock className={styles.cardIcon} aria-hidden="true" />}>
        <DataTable columns={PERMISSION_COLUMNS} rows={inbox.permissions} loading={loading} skeletonRows={3}
          emptyState={empty("permission")} rowActions={actions("permission")} caption="Permission requests waiting for you" />
      </Card>
      <Card padding="none" title="Work from home" subtitle={loading ? "Loading..." : `${inbox.wfh.length} waiting for you`}
        actions={<House className={styles.cardIcon} aria-hidden="true" />}>
        <DataTable columns={WFH_COLUMNS} rows={inbox.wfh} loading={loading} skeletonRows={3}
          emptyState={empty("WFH")} rowActions={actions("wfh")} caption="WFH requests waiting for you" />
      </Card>
      <Card padding="none" title="Missed punches" subtitle={loading ? "Loading..." : `${inbox.regularizations.length} waiting for you`}
        actions={<Fingerprint className={styles.cardIcon} aria-hidden="true" />}>
        <DataTable columns={PUNCH_COLUMNS} rows={inbox.regularizations} loading={loading} skeletonRows={3}
          emptyState={empty("missed-punch")} rowActions={actions("regularization")} caption="Missed-punch requests waiting for you" />
      </Card>
      {decision && <DecisionModal decision={decision} onConfirm={decide} onClose={() => setDecision(null)} />}
    </Page>
  );
};

export default TeamApprovalsPage;
