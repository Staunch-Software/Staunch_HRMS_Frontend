import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CircleCheck, CircleX, Hourglass, Landmark, ListChecks } from "lucide-react";
import styles from "../../BankChange/BankChange.module.css";
import { Alert, Button, Card, DataTable, Page, SearchInput, StatCard, Tabs, Toolbar, formatDate } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import { BankStatusPill } from "../../BankChange/BankChangeShared";
import { bankChangeApiService } from "../../../services/bankChangeApiService";

export const detailPath = (id) => `/app/bank-change/request/${id}`;

// status: value of the API's `status` filter.
const TABS = [
  { to: "/app/bank-change/all", label: "All", countKey: "total", status: "ALL", title: "All bank change requests" },
  { to: "/app/bank-change/pending", label: "Pending", countKey: "pending", status: "PENDING_HR", title: "Pending bank change requests" },
  { to: "/app/bank-change/approved", label: "Approved", countKey: "approved", status: "APPROVED", title: "Approved bank change requests" },
  { to: "/app/bank-change/rejected", label: "Rejected", countKey: "rejected", status: "REJECTED", title: "Rejected bank change requests" },
];

const EMPTY_TEXT = {
  PENDING_HR: "No bank change request is waiting for HR.",
  APPROVED: "No bank change request has been approved yet.",
  REJECTED: "No bank change request has been rejected.",
};

const COLUMNS = [
  { key: "employee_name", header: "Employee name", sortable: true, minWidth: 170,
    render: (r) => <span className={styles.name}>{r.employee_name}</span> },
  { key: "employee_code", header: "Employee ID", sortable: true },
  { key: "department", header: "Department", sortable: true, render: (r) => r.department || "-" },
  { key: "current_bank_name", header: "Current bank", render: (r) => r.current_bank_name || "-" },
  { key: "bank_name", header: "Requested bank", sortable: true },
  { key: "submitted_at", header: "Submitted", sortable: true, render: (r) => formatDate(r.submitted_at) },
  { key: "status", header: "Status", minWidth: 150, render: (r) => <BankStatusPill status={r.status} label={r.status_label} /> },
];

const COUNT_REFRESH_MS = 60000;

const useCounts = () => {
  const { pathname } = useLocation();
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      bankChangeApiService.hr.counts().then((data) => !cancelled && setCounts(data)).catch(() => {});
    load();
    const timer = setInterval(load, COUNT_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);
  return counts;
};

const BankChangeListPage = ({ status, title }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(() => bankChangeApiService.hr.list(status, term), [status, term]);
  const { data, loading, error, reload } = useLoader(load, "Could not load the bank change requests.");
  const rows = data || [];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title={title} subtitle={loading ? "Loading..." : `${rows.length} request${rows.length === 1 ? "" : "s"}`}>
        <Toolbar inset>
          <SearchInput value={search} onChange={setSearch} placeholder="Search by employee or request ID" width={300} />
        </Toolbar>
        <DataTable stackOnMobile columns={COLUMNS} rows={rows} loading={loading} pagination caption={title}
          defaultSort={{ key: "submitted_at", direction: "desc" }} onRowClick={(r) => navigate(detailPath(r.id))}
          emptyState={{
            icon: Landmark,
            title: term ? "No requests match your search" : "No requests found",
            text: term ? "Try a different name or request ID." : EMPTY_TEXT[status] || "Bank change requests raised by employees appear here.",
          }}
          rowActions={(r) => (
            <Button size="sm" variant={r.status === "PENDING_HR" ? "soft" : "ghost"} to={detailPath(r.id)}>
              {r.status === "PENDING_HR" ? "Review" : "Open"}
            </Button>
          )} />
      </Card>
    </>
  );
};

const BankChangeAdminPage = () => {
  const counts = useCounts();
  const tabs = useMemo(
    () => TABS.map(({ countKey, status, title, ...tab }) => (counts ? { ...tab, count: counts[countKey] } : tab)),
    [counts]
  );
  const stat = (key) => (counts ? counts[key] : "-");

  return (
    <Page>
      <div className={styles.stats}>
        <StatCard icon={ListChecks} label="Total requests" value={stat("total")} tone="primary" loading={!counts} />
        <StatCard icon={Hourglass} label="Pending requests" value={stat("pending")} tone="warning" loading={!counts} />
        <StatCard icon={CircleCheck} label="Approved requests" value={stat("approved")} tone="success" loading={!counts} />
        <StatCard icon={CircleX} label="Rejected requests" value={stat("rejected")} tone="danger" loading={!counts} />
      </div>
      <Tabs items={tabs} ariaLabel="Bank change requests" />
      <Routes>
        <Route index element={<Navigate to="pending" replace />} />
        {TABS.map((tab) => (
          <Route key={tab.status} path={tab.to.split("/").pop()} element={<BankChangeListPage status={tab.status} title={tab.title} />} />
        ))}
        <Route path="*" element={<Navigate to="/app/bank-change/pending" replace />} />
      </Routes>
    </Page>
  );
};

export default BankChangeAdminPage;
