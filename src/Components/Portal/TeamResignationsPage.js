import React, { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserMinus } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, Page, PageHeader, Tabs, formatDate } from "../../ui";
import styles from "../Resignation/Resignation.module.css";
import useLoader from "../Resignation/useLoader";
import { RequestStatusPill } from "../Resignation/ResignationPills";
import { resignationApiService } from "../../services/resignationApiService";

const COLUMNS = [
  { key: "employee", header: "Employee", minWidth: 180, sortValue: (r) => r.employee.name,
    render: (r) => (
      <span className={styles.stack}>
        <span className={styles.name}>{r.employee.name}</span>
        <span className={styles.muted}>{r.employee.code}{r.employee.designation ? ` · ${r.employee.designation}` : ""}</span>
      </span>
    ) },
  { key: "request_no", header: "Request no.", sortable: true },
  { key: "submitted_at", header: "Submitted", sortable: true, render: (r) => formatDate(r.submitted_at) },
  { key: "proposed_last_working_day", header: "Proposed last day", render: (r) => formatDate(r.proposed_last_working_day) },
  { key: "status", header: "Status", minWidth: 200,
    render: (r) => (
      <span className={styles.stack}>
        <RequestStatusPill status={r.status} label={r.status_label} />
        {r.needs_my_action && r.status === "PENDING_MANAGER" && <Badge tone="primary" size="sm">Needs your decision</Badge>}
        {r.documents_pending_my_review > 0 && (
          <Badge tone="warning" size="sm">
            {r.documents_pending_my_review} letter{r.documents_pending_my_review > 1 ? "s" : ""} to review
          </Badge>
        )}
      </span>
    ) },
];

const TeamResignationsPage = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("action");
  const load = useCallback(() => resignationApiService.team.list(), []);
  const { data, loading, error, reload } = useLoader(load, "Could not load your team's resignations.");

  const all = useMemo(() => data || [], [data]);
  const waiting = useMemo(() => all.filter((r) => r.needs_my_action), [all]);
  const rows = filter === "action" ? waiting : all;

  return (
    <Page>
      <PageHeader subtitle="Resignations of the employees who report to you. Approve or reject them and review their relieving and experience letters." />
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Tabs ariaLabel="Team resignations" value={filter} onChange={setFilter} items={[
        { value: "action", label: "Awaiting my action", count: loading ? undefined : waiting.length },
        { value: "all", label: "All requests", count: loading ? undefined : all.length },
      ]} />
      <Card padding="none">
        <DataTable columns={COLUMNS} rows={rows} loading={loading} pagination caption="Team resignation requests"
          defaultSort={{ key: "submitted_at", direction: "desc" }}
          onRowClick={(r) => navigate(`/portal/team-resignations/${r.id}`)}
          emptyState={{
            icon: UserMinus,
            title: filter === "action" ? "Nothing waiting for you" : "No resignations in your team",
            text: filter === "action" ? "Requests and letters that need your decision appear here." : "Resignations of your direct reports appear here.",
          }}
          rowActions={(r) => <Button size="sm" variant={r.needs_my_action ? "soft" : "ghost"} to={`/portal/team-resignations/${r.id}`}>{r.needs_my_action ? "Review" : "View"}</Button>} />
      </Card>
    </Page>
  );
};

export default TeamResignationsPage;
