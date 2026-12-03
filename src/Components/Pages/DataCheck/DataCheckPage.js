// Employee data check: missing or invalid details that block payroll or statutory files.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertOctagon, CheckCircle2, Pencil, RefreshCw, TriangleAlert, Users } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, Dropdown, FilterChip, Grid, Page, PageHeader, SearchInput, Select,
  StatCard, Toolbar, formatNumber,
} from "../../../ui";
import { getDataCheck } from "../../../services/reportsApiService";
import styles from "./DataCheckPage.module.css";

const SEVERITY_OPTIONS = [
  { value: "", label: "All" },
  { value: "blocking", label: "Blocking" },
  { value: "warning", label: "Warnings only" },
];

const DataCheckPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [issue, setIssue] = useState("");
  const [severity, setSeverity] = useState("");
  const [department, setDepartment] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getDataCheck());
    } catch (err) {
      setError(err.message || "Could not run the data check.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.summary;
  const byIssue = summary?.by_issue || [];
  const departments = useMemo(
    () => [...new Set((data?.employees || []).map((e) => e.department || "Unassigned"))].sort(),
    [data]
  );

  const rows = useMemo(() => {
    const text = q.trim().toLowerCase();
    return (data?.employees || []).filter((e) => {
      if (text && !`${e.employee_code} ${e.name}`.toLowerCase().includes(text)) return false;
      if (issue && !e.issues.some((i) => i.code === issue)) return false;
      if (severity === "blocking" && !e.blocking) return false;
      if (severity === "warning" && e.blocking) return false;
      if (department && (e.department || "Unassigned") !== department) return false;
      return true;
    });
  }, [data, q, issue, severity, department]);

  const issueLabel = byIssue.find((i) => i.code === issue)?.label;

  const columns = [
    { key: "employee_code", header: "Code", sortable: true, width: 110 },
    { key: "name", header: "Employee", sortable: true },
    { key: "department", header: "Department", sortable: true, render: (e) => e.department || "-" },
    { key: "pay_group", header: "Pay group", render: (e) => e.pay_group || "-" },
    {
      key: "issues",
      header: "Issues",
      sortValue: (e) => e.blocking * 100 + e.warnings,
      sortable: true,
      render: (e) => (
        <div className={styles.issues}>
          {e.issues.map((i) => (
            <Badge key={i.code} tone={i.severity === "blocking" ? "danger" : "warning"} size="sm" title={i.detail || undefined}>
              {i.label}
            </Badge>
          ))}
        </div>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        subtitle="Active employees whose records are missing details payroll, bank files or statutory returns need. Blocking issues stop payroll or the bank transfer."
        actions={<Button iconLeft={RefreshCw} onClick={load} loading={loading}>Check again</Button>}
      />
      {error && <Alert tone="danger" title="Data check failed">{error}</Alert>}

      <Grid min={220}>
        <StatCard loading={loading} icon={Users} tone="primary" label="Employees checked" value={formatNumber(summary?.employees_checked ?? 0)} footnote="Active employees" />
        <StatCard loading={loading} icon={TriangleAlert} tone="warning" label="Need attention" value={formatNumber(summary?.employees_with_issues ?? 0)} footnote="At least one issue" onClick={() => setSeverity("")} />
        <StatCard loading={loading} icon={AlertOctagon} tone="danger" label="Blocking" value={formatNumber(summary?.employees_blocking ?? 0)} footnote="Stop payroll or the bank transfer" onClick={() => setSeverity("blocking")} />
        <StatCard
          loading={loading}
          icon={CheckCircle2}
          tone="success"
          label="Complete"
          value={formatNumber(Math.max(0, (summary?.employees_checked ?? 0) - (summary?.employees_with_issues ?? 0)))}
          footnote="No issues found"
        />
      </Grid>

      {byIssue.length > 0 && (
        <Card title="Issues found" subtitle="Click an issue to list the employees who have it.">
          <div className={styles.issueGrid}>
            {byIssue.map((i) => (
              <button
                key={i.code}
                type="button"
                className={`${styles.issueChip} ${issue === i.code ? styles.active : ""}`}
                onClick={() => setIssue(issue === i.code ? "" : i.code)}
              >
                <Badge tone={i.severity === "blocking" ? "danger" : "warning"} size="sm" dot>
                  {i.severity === "blocking" ? "Blocking" : "Warning"}
                </Badge>
                <span className={styles.issueName}>{i.label}</span>
                <strong>{formatNumber(i.count)}</strong>
              </button>
            ))}
          </div>
        </Card>
      )}

      <Card padding="none">
        <Toolbar
          inset
          actions={
            (issue || severity || department || q) && (
              <Button size="sm" variant="ghost" onClick={() => { setIssue(""); setSeverity(""); setDepartment(""); setQ(""); }}>
                Clear filters
              </Button>
            )
          }
        >
          <SearchInput value={q} onChange={setQ} placeholder="Search code or name" width={240} />
          <Dropdown width={260} trigger={<FilterChip label={issueLabel || "Issue"} active={!!issue} />}>
            {(close) => (
              <Select
                options={byIssue.map((i) => ({ value: i.code, label: `${i.label} (${i.count})` }))}
                value={issue}
                onChange={(v) => { setIssue(v || ""); close(); }}
                placeholder="Any issue"
                isClearable
              />
            )}
          </Dropdown>
          <Dropdown width={220} trigger={<FilterChip label={SEVERITY_OPTIONS.find((o) => o.value === severity && o.value)?.label || "Severity"} active={!!severity} />}>
            {(close) => (
              <Select options={SEVERITY_OPTIONS} value={severity} onChange={(v) => { setSeverity(v || ""); close(); }} />
            )}
          </Dropdown>
          <Dropdown width={240} trigger={<FilterChip label={department || "Department"} active={!!department} />}>
            {(close) => (
              <Select
                options={departments.map((d) => ({ value: d, label: d }))}
                value={department}
                onChange={(v) => { setDepartment(v || ""); close(); }}
                placeholder="Any department"
                isClearable
              />
            )}
          </Dropdown>
        </Toolbar>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          pagination
          defaultSort={{ key: "issues", direction: "desc" }}
          rowActions={(e) => (
            <Button variant="ghost" size="sm" iconLeft={Pencil} to={`/app/employee/edit/${e.id}`}>
              Edit
            </Button>
          )}
          emptyState={
            data && !data.employees.length
              ? { icon: CheckCircle2, title: "Every employee record is complete", text: "Nothing needs attention." }
              : { title: "No employees match", text: "Try clearing the filters." }
          }
        />
      </Card>
    </Page>
  );
};

export default DataCheckPage;
