import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Plus, Trash2, Wallet } from "lucide-react";
import {
  Button,
  Card,
  DataTable,
  IconButton,
  SearchInput,
  Select,
  StatusPill,
  Toolbar,
  formatDate,
} from "../../../../ui";
import RunSourceBadge from "../RunSourceBadge";
import { AWAITING_APPROVAL, money, periodLabel, runTypeLabel } from "../runFormat";
import styles from "../RunPayrollPage.module.css";

export const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft", statuses: ["Draft"] },
  { value: "awaiting", label: "Awaiting approval", statuses: AWAITING_APPROVAL },
  { value: "approved", label: "Approved", statuses: ["Approved"] },
  { value: "paid", label: "Paid", statuses: ["Paid"] },
  { value: "failed", label: "Failed or cancelled", statuses: ["Failed", "Cancelled"] },
];

const RunsTable = ({ runs, loading, scheduleName, groupLabel, statusFilter, onStatusFilter, onCreate, onDelete }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const open = (run) => navigate(`/app/payroll/run-payroll/${run.id}`);

  const filtered = useMemo(() => {
    const statuses = STATUS_FILTERS.find((f) => f.value === statusFilter)?.statuses;
    const q = query.trim().toLowerCase();
    return runs.filter((run) => {
      if (statuses && !statuses.includes(run.status)) return false;
      if (!q) return true;
      const text = `#${run.id} ${groupLabel(run.payGroupId)} ${scheduleName(run.payScheduleId)} ${run.periodStart} ${run.periodEnd} ${run.runType}`;
      return text.toLowerCase().includes(q);
    });
  }, [runs, statusFilter, query, groupLabel, scheduleName]);

  const columns = [
    {
      key: "id",
      header: "Run",
      sortable: true,
      render: (run) => (
        <span className={styles.runName}>
          <span className={styles.runGroup}>{groupLabel(run.payGroupId)}</span>
          <span className={styles.runMeta}>
            Run #{run.id} · {runTypeLabel(run.runType)}
          </span>
        </span>
      ),
    },
    {
      key: "periodStart",
      header: "Period",
      sortable: true,
      render: (run) => <span className={styles.nowrap}>{periodLabel(run.periodStart, run.periodEnd)}</span>,
    },
    { key: "schedule", header: "Pay schedule", accessor: (run) => scheduleName(run.payScheduleId), sortable: true },
    {
      key: "payDate",
      header: "Pay date",
      sortable: true,
      render: (run) => <span className={styles.nowrap}>{formatDate(run.payDate)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (run) => (
        <span className={styles.statusCell}>
          <StatusPill status={run.status} />
          <RunSourceBadge source={run.source} />
        </span>
      ),
    },
    { key: "totalNet", header: "Net pay", align: "right", sortable: true, render: (run) => money(run.totalNet) },
  ];

  const emptyState = runs.length
    ? { icon: Wallet, title: "No runs match", text: "Try a different search or status." }
    : {
        icon: Wallet,
        title: "No payroll runs yet",
        text: "Create a run for a pay schedule, or import a monthly payroll workbook.",
        action: (
          <Button size="sm" variant="primary" iconLeft={Plus} onClick={onCreate}>
            Create run
          </Button>
        ),
      };

  return (
    <Card padding="none" title="Payroll runs" subtitle="Open a run to enter inputs, calculate and approve it">
      <Toolbar inset>
        <SearchInput value={query} onChange={setQuery} placeholder="Search runs" size="sm" />
        <div className={styles.filterSelect}>
          <Select
            size="sm"
            aria-label="Filter by status"
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={(v) => onStatusFilter(v || "all")}
            isSearchable={false}
          />
        </div>
      </Toolbar>
      <DataTable
        stackOnMobile
        columns={columns}
        rows={filtered}
        loading={loading}
        pagination
        onRowClick={open}
        rowActions={(run) => (
          <>
            {onDelete && run.status !== "Paid" && (
              <IconButton icon={Trash2} label={`Delete run #${run.id}`} size="sm"
                onClick={(e) => { e?.stopPropagation?.(); onDelete(run); }} />
            )}
            <IconButton icon={ChevronRight} label={`Open run #${run.id}`} size="sm" onClick={() => open(run)} />
          </>
        )}
        caption="Payroll runs"
        emptyState={emptyState}
      />
    </Card>
  );
};

export default RunsTable;
