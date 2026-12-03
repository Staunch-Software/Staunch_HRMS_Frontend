// Settings > Users & Access > Activity history: who changed what, when.
import React, { useCallback, useEffect, useState } from "react";
import { Download, History, RotateCcw } from "lucide-react";
import { Alert, Button, Card, DataTable, DateInput, FormField, Page, PageHeader, SearchInput, Select, useToast } from "../../../../ui";
import { auditLogApiService } from "../../../../services/auditLogApiService";
import useEmployeeOptions from "../../Payroll/useEmployeeOptions";
import { ActivityDetailsDrawer, CATEGORY_OPTIONS, CategoryBadge, actionLabel, formatWhen } from "./activityShared";
import styles from "./Activity.module.css";

const BLANK = { date_from: "", date_to: "", employee_id: null, actor: null, category: null, q: "" };

const ActivityHistoryPage = () => {
  const toast = useToast();
  const { options: employeeOptions, loading: employeesLoading } = useEmployeeOptions();
  const [filters, setFilters] = useState(BLANK);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState({ items: [], total: 0 });
  const [actors, setActors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => (f.q === search ? f : { ...f, q: search })), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    auditLogApiService.filters().then((o) => setActors(o.actors || [])).catch(() => setActors([]));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    return auditLogApiService
      .list({ ...filters, page, page_size: pageSize })
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load the activity history."))
      .finally(() => setLoading(false));
  }, [filters, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key, value) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };

  const reset = () => {
    setSearch("");
    setPage(1);
    setFilters(BLANK);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await auditLogApiService.exportExcel(filters);
    } catch (err) {
      toast.error(err.message || "The export failed.", "Could not export");
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { key: "created_at", header: "When", width: 170, render: (row) => <span className={styles.when}>{formatWhen(row.created_at)}</span> },
    { key: "actor_username", header: "Who", render: (row) => row.actor_username || <span className={styles.secondary}>system</span> },
    {
      key: "action",
      header: "Action",
      render: (row) => (
        <span className={styles.stacked}>
          <CategoryBadge category={row.category} />
          <span className={styles.secondary}>{actionLabel(row.action)}</span>
        </span>
      ),
    },
    {
      key: "employee_name",
      header: "Employee",
      render: (row) =>
        row.employee_name ? (
          <span className={styles.stacked}>
            <span>{row.employee_name}</span>
            <span className={styles.secondary}>{row.employee_code}</span>
          </span>
        ) : (
          <span className={styles.secondary}>-</span>
        ),
    },
    { key: "summary", header: "Summary", className: styles.summaryCell },
  ];

  const hasFilters = JSON.stringify(filters) !== JSON.stringify(BLANK);

  return (
    <Page>
      <PageHeader
        subtitle="Every change to employees, requests, attendance, payroll and settings, with who made it and when. Sensitive numbers are never shown in full."
        actions={<Button iconLeft={Download} loading={exporting} onClick={handleExport}>Export to Excel</Button>}
      />
      {error && <Alert tone="danger" title="Activity history could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <div className={styles.filters}>
          <FormField label="From">
            <DateInput value={filters.date_from} onChange={(e) => setFilter("date_from", e.target.value)} />
          </FormField>
          <FormField label="To">
            <DateInput value={filters.date_to} onChange={(e) => setFilter("date_to", e.target.value)} />
          </FormField>
          <FormField label="Employee">
            <Select options={employeeOptions} value={filters.employee_id} isLoading={employeesLoading} isClearable
              placeholder="All employees" onChange={(v) => setFilter("employee_id", v)} />
          </FormField>
          <FormField label="User">
            <Select options={actors.map((a) => ({ value: a, label: a }))} value={filters.actor} isClearable
              placeholder="Any user" onChange={(v) => setFilter("actor", v)} />
          </FormField>
          <FormField label="Category">
            <Select options={CATEGORY_OPTIONS} value={filters.category} isClearable isSearchable={false}
              placeholder="All categories" onChange={(v) => setFilter("category", v)} />
          </FormField>
          <FormField label="Search summary">
            <SearchInput value={search} onChange={setSearch} placeholder="e.g. Casual Leave" />
          </FormField>
          <div className={styles.filterActions}>
            <Button variant="ghost" iconLeft={RotateCcw} disabled={!hasFilters && !search} onClick={reset}>Clear filters</Button>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={data.items}
          loading={loading}
          onRowClick={setSelected}
          pagination={{
            page,
            pageSize,
            total: data.total,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size);
              setPage(1);
            },
          }}
          emptyState={{ icon: History, title: "No activity found", text: hasFilters ? "Try different filters." : "Changes will appear here as people use the system." }}
          caption="Activity history"
        />
      </Card>
      <ActivityDetailsDrawer entry={selected} onClose={() => setSelected(null)} />
    </Page>
  );
};

export default ActivityHistoryPage;
