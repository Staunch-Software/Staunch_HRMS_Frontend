// Payroll Summary: month totals by pay group and department against the previous month.
import React, { useCallback, useEffect, useState } from "react";
import { Building2, Download, FileSpreadsheet, Landmark, Receipt, Users, Wallet } from "lucide-react";
import {
  Alert, BarChart, Button, Card, DataTable, Grid, Page, PageHeader, StatCard, StatusPill, TextInput,
  formatCurrency, formatNumber, useToast,
} from "../../../../ui";
import { downloadPayrollSummary, getPayrollSummary } from "../../../../services/reportsApiService";
import { currentMonth, useReportOptions } from "../../Reports/ReportsPage";
import styles from "./PayrollSummaryPage.module.css";

const money = (v) => (v === null || v === undefined ? "-" : formatCurrency(v));

const changeCell = (v) => {
  if (v === null || v === undefined) return <span className={styles.muted}>-</span>;
  const sign = v > 0 ? "+" : "";
  return <span className={v > 0 ? styles.up : v < 0 ? styles.down : undefined}>{`${sign}${v.toFixed(1)}%`}</span>;
};

const columns = (nameHeader) => [
  { key: "name", header: nameHeader, sortable: true },
  { key: "headcount", header: "Employees", align: "right", sortable: true },
  { key: "gross", header: "Gross", align: "right", sortable: true, render: (r) => money(r.gross) },
  { key: "deductions", header: "Deductions", align: "right", sortable: true, render: (r) => money(r.deductions) },
  { key: "net", header: "Net pay", align: "right", sortable: true, render: (r) => money(r.net) },
  { key: "employer_cost", header: "Employer cost", align: "right", sortable: true, render: (r) => money(r.employer_cost) },
  { key: "tds", header: "TDS", align: "right", render: (r) => money(r.tds) },
  { key: "pf", header: "PF (EE+ER)", align: "right", render: (r) => money(r.pf) },
  { key: "esi", header: "ESI (EE+ER)", align: "right", render: (r) => money(r.esi) },
  { key: "previous_net", header: "Prev. net", align: "right", render: (r) => money(r.previous_net) },
  { key: "change_net_pct", header: "Change", align: "right", sortable: true, render: (r) => changeCell(r.change_net_pct) },
];

const PayrollSummaryPage = () => {
  const toast = useToast();
  const { options } = useReportOptions();
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (options?.months?.length) setMonth(options.months[0]);
  }, [options]);

  const load = useCallback(async () => {
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    setLoading(true);
    setError("");
    try {
      setData(await getPayrollSummary({ month }));
    } catch (err) {
      setError(err.message || "Could not load the payroll summary.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadPayrollSummary({ month });
      toast.success("Payroll summary downloaded");
    } catch (err) {
      toast.error(err.message, "Could not download");
    } finally {
      setDownloading(false);
    }
  };

  const t = data?.totals;
  const change = data?.change_pct || {};
  const prevLabel = data?.previous ? `vs ${data.previous.label}` : undefined;
  const trend = (key) => (change[key] === null || change[key] === undefined ? undefined : { value: change[key], label: prevLabel });
  const groups = data?.by_pay_group || [];
  const hasRuns = (data?.runs || []).length > 0;

  return (
    <Page>
      <PageHeader
        subtitle="Month totals across pay groups and departments, compared with the previous month."
        actions={
          <>
            <TextInput type="month" aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} />
            <Button iconLeft={Download} loading={downloading} disabled={!hasRuns} onClick={download}>
              Excel
            </Button>
            <Button iconLeft={FileSpreadsheet} to="/app/reports">All reports</Button>
          </>
        }
      />
      {error && (
        <Alert tone="danger" title="Could not load the summary" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {(data?.warnings || []).map((w) => (
        <Alert key={w} tone="warning">{w}</Alert>
      ))}
      {!loading && data && !hasRuns && (
        <Alert tone="info" title={`No payroll for ${data.label}`}>
          No calculated or approved payroll run ends in this month.
        </Alert>
      )}

      <Grid min={220}>
        <StatCard loading={loading} icon={Wallet} tone="primary" label="Gross pay" value={money(t?.gross)} trend={trend("gross")} footnote={`${formatNumber(t?.headcount ?? 0)} employees`} />
        <StatCard loading={loading} icon={Receipt} tone="warning" label="Deductions" value={money(t?.deductions)} trend={trend("deductions")} invertTrend footnote={`TDS ${money(t?.tds)}`} />
        <StatCard loading={loading} icon={Wallet} tone="success" label="Net pay" value={money(t?.net)} trend={trend("net")} footnote={data?.previous ? `${data.previous.label}: ${money(data.previous.totals.net)}` : "No previous month"} />
        <StatCard loading={loading} icon={Building2} tone="info" label="Employer cost" value={money(t?.employer_cost)} trend={trend("employer_cost")} invertTrend footnote={`Total cost ${money(t?.total_cost)}`} />
        <StatCard loading={loading} icon={Users} tone="neutral" label="Headcount" value={formatNumber(t?.headcount ?? 0)} trend={trend("headcount")} footnote="Employees paid in the month" />
        <StatCard loading={loading} icon={Landmark} tone="primary" label="PF" value={money(t?.pf)} trend={trend("pf")} footnote={`Employee ${money(t?.pf_employee)} · employer ${money(t?.pf_employer)}`} />
        <StatCard loading={loading} icon={Landmark} tone="info" label="ESI" value={money(t?.esi)} trend={trend("esi")} footnote={`Employee ${money(t?.esi_employee)} · employer ${money(t?.esi_employer)}`} />
        <StatCard loading={loading} icon={Receipt} tone="warning" label="TDS" value={money(t?.tds)} trend={trend("tds")} footnote={`Professional tax ${money(t?.pt)}`} />
      </Grid>

      <Card title="Net pay by pay group" subtitle={data ? `${data.label}${data.previous ? ` and ${data.previous.label}` : ""}` : undefined}>
        <BarChart
          loading={loading}
          labels={groups.map((g) => g.name)}
          series={[
            { label: data?.label || "This month", data: groups.map((g) => g.net), color: "blue" },
            ...(data?.previous ? [{ label: data.previous.label, data: groups.map((g) => g.previous_net || 0), color: "slate" }] : []),
          ]}
          yFormat={(v) => formatCurrency(v, { compact: true })}
          emptyText="No payroll in this month"
          ariaLabel="Net pay by pay group"
        />
      </Card>

      <Card padding="none" title="By pay group">
        <DataTable columns={columns("Pay group")} rows={groups} rowKey="name" loading={loading} emptyState={{ title: "No payroll in this month" }} />
      </Card>
      <Card padding="none" title="By department">
        <DataTable columns={columns("Department")} rows={data?.by_department || []} rowKey="name" loading={loading} emptyState={{ title: "No payroll in this month" }} />
      </Card>

      {hasRuns && (
        <Card title="Runs counted" subtitle="Approved runs of the month; the latest calculated run where none is approved.">
          <ul className={styles.runs}>
            {data.runs.map((r) => (
              <li key={r.id}>
                <Button variant="link" to={`/app/payroll/run-payroll/${r.id}`}>{r.label}</Button>
                <span className={styles.muted}>{r.period_start} to {r.period_end} · paid {r.pay_date}</span>
                <StatusPill status={r.status} size="sm" />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
};

export default PayrollSummaryPage;
