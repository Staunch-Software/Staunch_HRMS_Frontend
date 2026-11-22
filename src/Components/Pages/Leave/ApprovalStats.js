// KPI tiles over the leave / permission / WFH / missed-punch queues: pending per step, approved
// this month and today. Loaded independently of the table filters.
import React, { useEffect, useState } from "react";
import { CalendarCheck, CalendarDays, Hourglass, UserCheck } from "lucide-react";
import StatCard from "../../../ui/StatCard";
import { Grid } from "../../../ui/PageHeader";
import { formatNumber } from "../../../ui/format";
import { formatDays, leaveApiService, todayIso } from "../../../services/leaveApiService";
import { wfhApiService } from "../../../services/wfhApiService";
import { regularizationApiService } from "../../../services/regularizationApiService";

const monthBounds = (today) => {
  const [y, m] = today.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${today.slice(0, 8)}01`, to: `${today.slice(0, 8)}${String(last).padStart(2, "0")}` };
};

const MONTH = new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" });

const load = async (kind) => {
  const today = todayIso();
  const { from, to } = monthBounds(today);
  const list = {
    leave: leaveApiService.hr.listLeave, wfh: wfhApiService.hr.list, regularization: regularizationApiService.hr.list,
  }[kind] || leaveApiService.hr.listPermissions;
  const ranged = kind === "leave" || kind === "wfh";
  const [pending, approved] = await Promise.all([
    list({ status: "PENDING" }),
    list({ status: "APPROVED", date_from: from, date_to: to }),
  ]);
  const p = pending || [];
  const a = approved || [];
  const todayRows =
    ranged ? a.filter((r) => r.from_date <= today && r.to_date >= today) : a.filter((r) => r.date === today);
  return {
    pendingHr: p.filter((r) => r.status === "PENDING_HR").length,
    pendingManager: p.filter((r) => r.status === "PENDING_MANAGER").length,
    approved: a.length,
    approvedAmount: a.reduce((sum, r) => sum + (Number(ranged ? r.days : r.minutes) || 0), 0),
    today: new Set(todayRows.map((r) => r.employee_id ?? r.employee_code)).size,
  };
};

const ApprovalStats = ({ kind, reloadKey, onFilter }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load(kind)
      .then((s) => alive && setStats(s))
      .catch(() => alive && setStats(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [kind, reloadKey]);

  const leave = kind === "leave";
  const wfh = kind === "wfh";
  const punch = kind === "regularization";
  const value = (key) => (stats ? formatNumber(stats[key]) : "-");

  return (
    <Grid min={210}>
      <StatCard loading={loading} icon={Hourglass} tone="warning" label="Pending with HR" value={value("pendingHr")}
        footnote="Waiting for your decision" onClick={() => onFilter("PENDING_HR")} />
      <StatCard loading={loading} icon={UserCheck} tone="neutral" label="Pending with manager" value={value("pendingManager")}
        footnote="HR acts after the manager approves" onClick={() => onFilter("PENDING_MANAGER")} />
      <StatCard loading={loading} icon={CalendarCheck} tone="success" label={`Approved · ${MONTH}`} value={value("approved")}
        footnote={stats && !punch ? (leave || wfh ? `${formatDays(stats.approvedAmount)} day(s) of ${wfh ? "WFH" : "leave"}` : `${formatNumber(stats.approvedAmount)} minutes`) : null} />
      <StatCard loading={loading} icon={CalendarDays} tone="info"
        label={punch ? "Corrected for today" : wfh ? "Working from home today" : leave ? "On leave today" : "Permissions today"} value={value("today")}
        footnote={punch ? "Approved missed punches for today" : wfh ? "Approved WFH, incl. half days" : leave ? "Approved leave, incl. half days" : "Employees with approved permission"} />
    </Grid>
  );
};

export default ApprovalStats;
