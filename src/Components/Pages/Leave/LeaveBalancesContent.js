import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CalendarPlus, History, Scale, SlidersHorizontal } from "lucide-react";
import styles from "./LeaveRequests.module.css";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import DataTable from "../../../ui/DataTable";
import FormField from "../../../ui/FormField";
import Select from "../../../ui/Select";
import SegmentedControl from "../../../ui/SegmentedControl";
import Toolbar, { SearchInput } from "../../../ui/Toolbar";
import { useToast } from "../../../ui/Toast";
import { PersonCell } from "./LeaveShared";
import AdjustBalanceModal from "./AdjustBalanceModal";
import { formatDays, leaveApiService } from "../../../services/leaveApiService";

const MonthBalanceCell = ({ b }) => (
  <span className={styles.balance}>
    <span className={styles.balanceValue}>{formatDays(b.month_available)}</span>
    {(Number(b.month_used) > 0 || Number(b.month_pending) > 0) && (
      <span className={styles.muted}>
        used {formatDays(b.month_used)}
        {Number(b.month_pending) > 0 && `, pending ${formatDays(b.month_pending)}`}
      </span>
    )}
  </span>
);

const MONTH_OPTIONS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
  "November", "December"].map((label, i) => ({ value: i + 1, label }));

const monthLabel = (ref) => {
  if (!ref) return "";
  const [y, m] = ref.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
};

// The current month and the 11 before it, newest first, as { value: "YYYY-MM", label: "Nov 2026" }.
const recentMonths = () => {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { value, label: d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }) };
  });
};

const monthlySummary = (r) =>
  `${r.credit_entries} credit entries (${formatDays(r.days_credited)} days), ${r.lapse_entries} lapse entries ` +
  `(${formatDays(r.days_lapsed)} days lapsed), ${r.carry_forward_entries} carry-forward entries ` +
  `(${formatDays(r.days_carried_forward)} days) across ${r.employees} employees.`;

const LeaveBalancesContent = () => {
  const toast = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [typeCode, setTypeCode] = useState(null);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adjusting, setAdjusting] = useState(null);
  const [confirmCredit, setConfirmCredit] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const months = useMemo(recentMonths, []);
  const [monthlyAction, setMonthlyAction] = useState(null); // "month" | "catchup"
  const [creditMonth, setCreditMonth] = useState(months[0].value);
  const [monthlyBusy, setMonthlyBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    return leaveApiService.hr
      .listBalances({ year, month })
      .then((data) => {
        setRows(data || []);
        setError("");
      })
      .catch((err) => setError(err.message || "Failed to load balances."))
      .finally(() => setLoading(false));
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const types = useMemo(() => (rows[0] ? rows[0].balances.map((b) => b.leave_type_code) : []), [rows]);
  const typeIndex = Math.max(types.indexOf(typeCode), 0);
  const selectedMonth = monthLabel(rows[0]?.month);
  const tiered = rows.some((r) => r.balances[typeIndex]?.tier_label);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.employee_code.toLowerCase().includes(q) || (r.employee_name || "").toLowerCase().includes(q));
  }, [rows, search]);

  const columns = useMemo(
    () => [
      { key: "employee", header: "Employee", sortable: true, minWidth: 170, sortValue: (r) => r.employee_name || r.employee_code,
        render: (r) => <PersonCell name={r.employee_name} code={r.employee_code} /> },
      ...(tiered ? [{ key: "tier", header: "Service tier", minWidth: 160,
        render: (r) => <span className={styles.muted}>{r.balances[typeIndex]?.tier_label || "-"}</span> }] : []),
      { key: "carried_forward", header: "Carry forward", align: "right", sortable: true,
        accessor: (r) => Number(r.balances[typeIndex]?.carried_forward ?? 0),
        render: (r) => formatDays(r.balances[typeIndex]?.carried_forward ?? 0) },
      { key: "month_credited", header: `Credited ${selectedMonth}`.trim(), align: "right", sortable: true,
        accessor: (r) => Number(r.balances[typeIndex]?.month_credited ?? 0),
        render: (r) => formatDays(r.balances[typeIndex]?.month_credited ?? 0) },
      { key: "month_available", header: `Balance ${selectedMonth}`.trim(), align: "right", sortable: true,
        accessor: (r) => Number(r.balances[typeIndex]?.month_available ?? 0),
        render: (r) => (r.balances[typeIndex] ? <MonthBalanceCell b={r.balances[typeIndex]} /> : "-") },
    ],
    [typeIndex, tiered, selectedMonth]
  );

  const runCredit = async () => {
    setCrediting(true);
    setError("");
    try {
      const result = await leaveApiService.hr.runCredit({ year });
      toast.show({
        type: "success",
        title: `Credit run for ${result.year}`,
        duration: 9000,
        message:
          `${result.credit_entries} credit entries (${formatDays(result.days_credited)} days), ` +
          `${result.carry_forward_entries} carry-forward entries (${formatDays(result.days_carried_forward)} days) ` +
          `across ${result.employees} employees.`,
      });
      load();
    } catch (err) {
      setError(err.message || "The credit run failed.");
    } finally {
      setCrediting(false);
      setConfirmCredit(false);
    }
  };

  const runMonthly = async () => {
    setMonthlyBusy(true);
    setError("");
    try {
      let result;
      let title;
      if (monthlyAction === "month") {
        const [y, m] = creditMonth.split("-").map(Number);
        result = await leaveApiService.hr.runMonthlyCredit(y, m);
        title = `Monthly credit for ${months.find((o) => o.value === creditMonth)?.label || creditMonth}`;
      } else {
        result = await leaveApiService.hr.runCreditCatchUp(null);
        title = `Monthly credit caught up for ${result.year} (${result.months.length} months)`;
      }
      toast.show({ type: "success", title, duration: 9000, message: monthlySummary(result) });
      if (result.missing_joining_date?.length) {
        toast.warning(
          `No credit for ${result.missing_joining_date.join(", ")}: enter their date of joining and run it again.`,
          "Date of joining missing"
        );
      }
      load();
    } catch (err) {
      setError(err.message || "The monthly credit failed.");
    } finally {
      setMonthlyBusy(false);
      setMonthlyAction(null);
    }
  };

  return (
    <>
      <PageHeader
        subtitle="Balances are built from credits, carry forward, approved leave, late-mark deductions, lapses and HR adjustments. Casual Leave is credited monthly by length of service (automatically on the 1st); set the annual entitlement of the other types before running the yearly credit. The month columns show the chosen month's own credit and what is left of it; enter an opening carry forward through Adjust."
        actions={
          <>
            <Button iconLeft={CalendarClock} disabled={monthlyBusy} onClick={() => setMonthlyAction("month")}>
              Run monthly credit
            </Button>
            <Button iconLeft={History} disabled={monthlyBusy} onClick={() => setMonthlyAction("catchup")}>
              Catch up this year
            </Button>
            <Button variant="primary" iconLeft={CalendarPlus} loading={crediting} onClick={() => setConfirmCredit(true)}>
              {crediting ? "Crediting..." : `Run credit for ${year}`}
            </Button>
          </>
        }
      />
      {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}
      <Card padding="none">
        <Toolbar inset>
          <SegmentedControl size="sm" ariaLabel="Year" value={year} onChange={setYear}
            options={[currentYear - 1, currentYear, currentYear + 1].map((y) => ({ value: y, label: String(y) }))} />
          <div className={styles.toolbarSelect}>
            <Select size="sm" aria-label="Month" options={MONTH_OPTIONS} value={month} isSearchable={false}
              onChange={(v) => v && setMonth(v)} />
          </div>
          {types.length > 1 && (
            <SegmentedControl size="sm" ariaLabel="Leave type" value={types[typeIndex]} onChange={setTypeCode}
              options={types.map((code) => ({ value: code, label: code }))} />
          )}
          <SearchInput size="sm" value={search} onChange={setSearch} placeholder="Code or name" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey="employee_id"
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          emptyState={{ icon: Scale, title: "No employees found" }}
          rowActions={(row) => (
            <Button size="sm" variant="ghost" iconLeft={SlidersHorizontal} onClick={() => setAdjusting(row)}>
              Adjust / ledger
            </Button>
          )}
          caption={`${types[typeIndex] || "Leave"} balances ${selectedMonth || year}`}
        />
      </Card>
      {adjusting && (
        <AdjustBalanceModal
          row={adjusting}
          year={year}
          onClose={() => setAdjusting(null)}
          onSaved={() => {
            setAdjusting(null);
            toast.success("Balance updated.");
            load();
          }}
        />
      )}
      <Modal open={confirmCredit} size="sm" onClose={() => !crediting && setConfirmCredit(false)} closeOnOverlay={!crediting}
        closeOnEsc={!crediting} title={`Credit leave for ${year}?`}
        footer={
          <>
            <Button onClick={() => setConfirmCredit(false)} disabled={crediting}>Cancel</Button>
            <Button variant="primary" loading={crediting} onClick={runCredit}>Run credit</Button>
          </>
        }>
        <p className={styles.note}>
          Yearly types get their annual entitlement (pro-rated for joiners), monthly types get every month started so far, and
          carry-forward is applied once. Running it again only adds what is missing.
        </p>
      </Modal>
      <Modal open={monthlyAction !== null} size="sm" onClose={() => !monthlyBusy && setMonthlyAction(null)}
        closeOnOverlay={!monthlyBusy} closeOnEsc={!monthlyBusy}
        title={monthlyAction === "month" ? "Run monthly credit?" : "Catch up monthly credit for this year?"}
        footer={
          <>
            <Button onClick={() => setMonthlyAction(null)} disabled={monthlyBusy}>Cancel</Button>
            <Button variant="primary" loading={monthlyBusy} onClick={runMonthly}>
              {monthlyAction === "month" ? "Run monthly credit" : "Catch up"}
            </Button>
          </>
        }>
        {monthlyAction === "month" ? (
          <>
            <FormField label="Month">
              <Select options={months} value={creditMonth} isSearchable={false} onChange={(v) => v && setCreditMonth(v)} />
            </FormField>
            <p className={styles.note}>
              Credits the month for leave types credited by length of service (Casual Leave: 1 day under 1 year of
              service, 2 days from 1 year) and lapses the previous month's unused days for employees under 1 year. This
              runs automatically on the 1st; running it again only adds what is missing.
            </p>
          </>
        ) : (
          <p className={styles.note}>
            Runs the monthly credit for every month of the current leave year up to this month, in order, including each
            month's lapse. Use it once after first setting up monthly credit. Running it again only adds what is missing.
          </p>
        )}
      </Modal>
    </>
  );
};

export default LeaveBalancesContent;
