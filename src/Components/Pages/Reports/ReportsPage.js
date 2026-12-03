// Reports hub: every HR report and statutory file with its filters.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote, CalendarDays, ClipboardCheck, Download, FileSpreadsheet, FileText, Landmark, Receipt, ShieldCheck,
} from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, DateInput, FormField, Grid, Modal, Page, PageHeader, Select, Skeleton,
  TextInput, formatCurrency, formatNumber, useToast,
} from "../../../ui";
import {
  checkEsi, checkPfEcr, checkTds24q, downloadAttendanceReport, downloadBankReconciliation, downloadEsi,
  downloadLeaveRegister, downloadPayrollSummary, downloadPfEcr, downloadTds24q, getBankReconciliation,
  getReportOptions,
} from "../../../services/reportsApiService";
import StatutoryCheckModal from "./StatutoryCheckModal";
import styles from "./Reports.module.css";

export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const currentFy = () => {
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
};

const currentQuarter = () => {
  const m = new Date().getMonth() + 1;
  return m >= 4 && m <= 6 ? 1 : m >= 7 && m <= 9 ? 2 : m >= 10 ? 3 : 4;
};

const toOptions = (rows) => (rows || []).map((r) => ({ value: r.id, label: r.name }));

export const useReportOptions = () => {
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getReportOptions()
      .then(setOptions)
      .catch((err) => setError(err.message || "Could not load report options."));
  }, []);
  return { options, error };
};

const MonthField = ({ value, onChange, label = "Month" }) => (
  <FormField label={label}>
    <TextInput type="month" value={value} onChange={(e) => onChange(e.target.value)} />
  </FormField>
);

const PickField = ({ label, options, value, onChange, placeholder = "All" }) => (
  <FormField label={label}>
    <Select options={options} value={value} onChange={(v) => onChange(v ?? "")} placeholder={placeholder} isClearable />
  </FormField>
);

const ReportCard = ({ icon: Icon, title, subtitle, badge, children, action, hint }) => (
  <Card
    className={styles.reportCard}
    title={
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Icon size={18} aria-hidden="true" />
        {title}
      </span>
    }
    subtitle={subtitle}
    actions={badge}
    footer={
      <div className={styles.cardFooter}>
        <span className={styles.hint}>{hint}</span>
        {action}
      </div>
    }
  >
    <div className={styles.fields}>{children}</div>
  </Card>
);

const DownloadButton = ({ onClick, label = "Download", disabled }) => {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onClick();
      toast.success("Report downloaded");
    } catch (err) {
      toast.error(err.message, "Could not download");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="primary" size="sm" iconLeft={Download} loading={busy} disabled={disabled} onClick={run}>
      {label}
    </Button>
  );
};

const reconColumns = [
  { key: "label", header: "Issue", sortable: true },
  { key: "employee_code", header: "Code", sortable: true, width: 100 },
  { key: "name", header: "Name", sortable: true },
  { key: "net_pay", header: "Net pay", align: "right", render: (r) => (r.net_pay == null ? "-" : formatCurrency(r.net_pay)) },
  { key: "file_amount", header: "In file", align: "right", render: (r) => (r.file_amount == null ? "-" : formatCurrency(r.file_amount)) },
  { key: "account", header: "Account", render: (r) => r.account || "-" },
  { key: "detail", header: "Detail" },
];

const ReconciliationModal = ({ runId, onClose }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!runId) return;
    setData(null);
    setError("");
    getBankReconciliation({ run_id: runId }).then(setData).catch((err) => setError(err.message));
  }, [runId]);
  const totals = data?.totals;
  return (
    <Modal
      open={!!runId}
      onClose={onClose}
      size="xl"
      title="Bank transfer reconciliation"
      subtitle={data ? `${data.run.label}${data.batch ? ` · ${data.batch.file_name}` : ""}` : undefined}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <DownloadButton label="Download Excel" disabled={!data} onClick={() => downloadBankReconciliation({ run_id: runId })} />
        </>
      }
    >
      <div className={styles.checkBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        {!data && !error && <Skeleton lines={5} />}
        {data && (
          <>
            {data.warnings.map((w) => (
              <Alert key={w} tone="warning">{w}</Alert>
            ))}
            <div className={styles.reconTotals}>
              <div>Employees to pay<strong>{formatNumber(totals.payable_employees)}</strong></div>
              <div>Run net pay<strong>{formatCurrency(totals.run_net)}</strong></div>
              <div>Bank file total<strong>{formatCurrency(totals.file_total)}</strong></div>
              <div>Difference<strong>{formatCurrency(totals.difference)}</strong></div>
            </div>
            {data.issues.length === 0 ? (
              <Alert tone="success">Every payable employee is in the bank file with the right amount.</Alert>
            ) : (
              <DataTable dense columns={reconColumns} rows={data.issues} rowKey={(r, i) => `${r.issue}-${i}`} pagination={{ pageSize: 10 }} />
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

const statSummary = (pairs) => (
  <>
    {pairs.map(([label, value]) => (
      <span key={label}>
        {label}: <strong>{value}</strong>
      </span>
    ))}
  </>
);

const ReportsPage = () => {
  const { options, error } = useReportOptions();
  const groupOptions = useMemo(() => toOptions(options?.pay_groups), [options]);
  const deptOptions = useMemo(() => toOptions(options?.departments), [options]);
  const locationOptions = useMemo(() => toOptions(options?.work_locations), [options]);
  const runOptions = useMemo(
    () => (options?.runs || []).map((r) => ({ value: r.id, label: `${r.label} · ${r.period_end} · ${r.status}` })),
    [options]
  );
  const fyOptions = useMemo(() => {
    const years = new Set([currentFy(), ...(options?.financial_years || [])]);
    return [...years].sort().reverse().map((y) => ({ value: y, label: `FY ${y}` }));
  }, [options]);

  const [month, setMonth] = useState(currentMonth());
  useEffect(() => {
    if (options?.months?.length) setMonth(options.months[0]);
  }, [options]);

  const [summary, setSummary] = useState({ run: "", group: "", dept: "" });
  const [attendance, setAttendance] = useState({ group: "", dept: "" });
  const [leave, setLeave] = useState({ from: `${currentMonth()}-01`, to: new Date().toISOString().slice(0, 10), dept: "" });
  const [reconRun, setReconRun] = useState("");
  const [openRecon, setOpenRecon] = useState(null);
  const [pf, setPf] = useState({ group: "" });
  const [esi, setEsi] = useState({ group: "", location: "" });
  const [tds, setTds] = useState({ fy: currentFy(), quarter: currentQuarter() });
  const [job, setJob] = useState(null);

  const openPf = useCallback(() => {
    const params = { month, pay_group_id: pf.group };
    setJob({
      title: "PF ECR file",
      subtitle: `Wage month ${month} · EPFO ECR 2.0 text file`,
      check: () => checkPfEcr(params),
      download: () => downloadPfEcr(params),
      summary: (r) =>
        statSummary([
          ["Members", formatNumber(r.members)],
          ["EPF wages", formatCurrency(r.totals.epf_wages)],
          ["Employee share", formatCurrency(r.totals.epf_contribution)],
          ["EPS", formatCurrency(r.totals.eps_contribution)],
          ["EPF-EPS difference", formatCurrency(r.totals.epf_eps_difference)],
        ]),
    });
  }, [month, pf]);

  const openEsi = useCallback(() => {
    const params = { month, pay_group_id: esi.group, work_location_id: esi.location };
    setJob({
      title: "ESI monthly contribution",
      subtitle: `Wage month ${month} · ESIC upload layout (save as .xls if the portal asks)`,
      check: () => checkEsi(params),
      download: () => downloadEsi(params),
      summary: (r) =>
        statSummary([
          ["Insured persons", formatNumber(r.members)],
          ["Total wages", formatCurrency(r.totals.wages)],
          ["Employee ESI", formatCurrency(r.totals.employee_esi)],
          ["Employer ESI", formatCurrency(r.totals.employer_esi)],
        ]),
    });
  }, [month, esi]);

  const openTds = useCallback(() => {
    const params = { financial_year: tds.fy, quarter: tds.quarter };
    setJob({
      title: "TDS 24Q quarterly data",
      subtitle: `FY ${tds.fy} · Q${tds.quarter}`,
      check: () => checkTds24q(params),
      download: () => downloadTds24q(params),
      note: "This Excel is data for the return preparation utility, not the FVU file. It contains full PAN and the download is recorded in the activity history.",
      summary: (r) =>
        statSummary([
          ["Deductee rows", formatNumber(r.totals.deductee_rows)],
          ["Amount paid", formatCurrency(r.totals.amount_paid)],
          ["TDS", formatCurrency(r.totals.tds)],
          ...(tds.quarter === 4 ? [["Annexure II employees", formatNumber(r.annexure_rows)]] : []),
        ]),
    });
  }, [tds]);

  return (
    <Page>
      <PageHeader
        subtitle="Excel reports and statutory files. Statutory files are checked before download; every download is recorded in the activity history."
        actions={<Button iconLeft={ClipboardCheck} to="/app/data-check">Employee data check</Button>}
      />
      {error && <Alert tone="danger" title="Could not load filters">{error}</Alert>}

      <div>
        <h3 className={styles.sectionTitle}>Payroll and HR reports</h3>
        <p className={styles.sectionText}>Months with a calculated or approved payroll run: {options?.months?.slice(0, 6).join(", ") || "none yet"}.</p>
      </div>
      <Grid min={340}>
        <ReportCard
          icon={FileSpreadsheet}
          title="Payroll summary"
          subtitle="One row per employee with every earning, deduction and employer cost; by pay group and department."
          hint={summary.run ? "Single run" : "All counted runs of the month"}
          action={
            <DownloadButton
              onClick={() =>
                downloadPayrollSummary(
                  summary.run
                    ? { run_id: summary.run }
                    : { month, pay_group_id: summary.group, department_id: summary.dept }
                )
              }
            />
          }
        >
          <MonthField value={month} onChange={setMonth} />
          <PickField label="Or one run" options={runOptions} value={summary.run} onChange={(v) => setSummary({ ...summary, run: v })} placeholder="Whole month" />
          <PickField label="Pay group" options={groupOptions} value={summary.group} onChange={(v) => setSummary({ ...summary, group: v })} />
          <PickField label="Department" options={deptOptions} value={summary.dept} onChange={(v) => setSummary({ ...summary, dept: v })} />
        </ReportCard>

        <ReportCard
          icon={CalendarDays}
          title="Attendance & LOP"
          subtitle="Present, leave and every kind of LOP from the processed attendance month."
          hint="Process the month first in Attendance > Monthly Summary"
          action={<DownloadButton onClick={() => downloadAttendanceReport({ month, pay_group_id: attendance.group, department_id: attendance.dept })} />}
        >
          <MonthField value={month} onChange={setMonth} />
          <PickField label="Pay group" options={groupOptions} value={attendance.group} onChange={(v) => setAttendance({ ...attendance, group: v })} />
          <PickField label="Department" options={deptOptions} value={attendance.dept} onChange={(v) => setAttendance({ ...attendance, dept: v })} />
        </ReportCard>

        <ReportCard
          icon={FileText}
          title="Leave register"
          subtitle="Applications in the period with status, days and approver; balances per leave type at the end date."
          action={
            <DownloadButton
              disabled={!leave.from || !leave.to}
              onClick={() => downloadLeaveRegister({ date_from: leave.from, date_to: leave.to, department_id: leave.dept })}
            />
          }
        >
          <FormField label="From">
            <DateInput value={leave.from} onChange={(e) => setLeave({ ...leave, from: e.target.value })} />
          </FormField>
          <FormField label="To">
            <DateInput value={leave.to} onChange={(e) => setLeave({ ...leave, to: e.target.value })} />
          </FormField>
          <PickField label="Department" options={deptOptions} value={leave.dept} onChange={(v) => setLeave({ ...leave, dept: v })} />
        </ReportCard>

        <ReportCard
          icon={Banknote}
          title="Bank transfer reconciliation"
          subtitle="Net pay against the latest bank file: missing, mismatched, duplicate accounts and missing bank details."
          hint="Account numbers are always masked"
          action={
            <Button size="sm" variant="primary" disabled={!reconRun} onClick={() => setOpenRecon(reconRun)}>
              Reconcile
            </Button>
          }
        >
          <PickField label="Payroll run" options={runOptions} value={reconRun} onChange={setReconRun} placeholder="Select a run" />
        </ReportCard>
      </Grid>

      <div>
        <h3 className={styles.sectionTitle}>Statutory files</h3>
        <p className={styles.sectionText}>
          Built from the month's approved runs (or the latest calculated run when none is approved, with a warning).
        </p>
      </div>
      <Grid min={340}>
        <ReportCard
          icon={Landmark}
          title="PF ECR"
          subtitle="EPFO ECR 2.0 text file: one line per member, fields joined by #~#."
          hint="Checks UAN, name and EPF wages first"
          action={<Button size="sm" variant="primary" iconLeft={ShieldCheck} onClick={openPf}>Check & download</Button>}
        >
          <MonthField value={month} onChange={setMonth} label="Wage month" />
          <PickField label="Pay group" options={groupOptions} value={pf.group} onChange={(v) => setPf({ group: v })} />
        </ReportCard>

        <ReportCard
          icon={Receipt}
          title="ESI monthly contribution"
          subtitle="ESIC upload layout with the reason-code list on a second sheet."
          hint="Checks IP numbers and the wage ceiling first"
          action={<Button size="sm" variant="primary" iconLeft={ShieldCheck} onClick={openEsi}>Check & download</Button>}
        >
          <MonthField value={month} onChange={setMonth} label="Wage month" />
          <PickField label="Pay group" options={groupOptions} value={esi.group} onChange={(v) => setEsi({ ...esi, group: v })} />
          <PickField label="Work location" options={locationOptions} value={esi.location} onChange={(v) => setEsi({ ...esi, location: v })} />
        </ReportCard>

        <ReportCard
          icon={FileSpreadsheet}
          title="TDS 24Q data"
          subtitle="Deductee details and monthly summary; Q4 adds Annexure II salary details. Data for the return utility, not the FVU."
          badge={<Badge tone="warning" size="sm">Full PAN</Badge>}
          hint="Checks PAN format first"
          action={<Button size="sm" variant="primary" iconLeft={ShieldCheck} onClick={openTds}>Check & download</Button>}
        >
          <FormField label="Financial year">
            <Select options={fyOptions} value={tds.fy} onChange={(v) => v && setTds({ ...tds, fy: v })} />
          </FormField>
          <FormField label="Quarter">
            <Select
              options={[1, 2, 3, 4].map((q) => ({ value: q, label: `Q${q} (${["Apr-Jun", "Jul-Sep", "Oct-Dec", "Jan-Mar"][q - 1]})` }))}
              value={tds.quarter}
              onChange={(v) => v && setTds({ ...tds, quarter: v })}
            />
          </FormField>
        </ReportCard>
      </Grid>

      <StatutoryCheckModal
        open={!!job}
        onClose={() => setJob(null)}
        title={job?.title}
        subtitle={job?.subtitle}
        check={job?.check}
        download={job?.download}
        summary={job?.summary}
        note={job?.note}
      />
      <ReconciliationModal runId={openRecon} onClose={() => setOpenRecon(null)} />
    </Page>
  );
};

export default ReportsPage;
