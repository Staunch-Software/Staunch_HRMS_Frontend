// Handover Tracking and Asset Clearance: approved exits with checklist progress per category.
import React, { useCallback, useMemo } from "react";
import { UserMinus } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, Skeleton, formatDate } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import { CategoryChips } from "../../Resignation/ExitProgress";
import { detailPath, employeeColumn, useDetails } from "./resignationShared";
import { exitProgress, resignationApiService } from "../../../services/resignationApiService";

const MODES = {
  handover: {
    title: "Handover tracking",
    subtitle: "Knowledge handover and pending work of employees who are leaving.",
    categories: ["HANDOVER", "WORK"],
    empty: "No handover or pending-work items have been added yet. Add them in the exit checklist of the request.",
  },
  asset: {
    title: "Asset clearance",
    subtitle: "Company assets and system access to be returned or revoked before the last working day.",
    categories: ["ASSET", "ACCESS"],
    empty: "No asset or access items have been added yet. Add them in the exit checklist of the request.",
  },
};

const ChecklistTrackingPage = ({ mode }) => {
  const config = MODES[mode];
  const load = useCallback(() => resignationApiService.hr.list("approved"), []);
  const { data, loading, error, reload } = useLoader(load, "Could not load the approved resignations.");
  const rows = useMemo(() => (data || []).filter((r) => r.status === "HR_APPROVED"), [data]);
  const { details } = useDetails(rows);

  const columns = [
    employeeColumn,
    { key: "request_no", header: "Request no." },
    { key: "confirmed_last_working_day", header: "Last working day",
      render: (r) => formatDate(r.confirmed_last_working_day || r.proposed_last_working_day) },
    { key: "progress", header: "Checklist progress", minWidth: 280,
      render: (r) => {
        const d = details[r.id];
        if (d === undefined) return <Skeleton width={160} />;
        if (d === null) return <Badge tone="danger" size="sm">Could not load</Badge>;
        const scoped = d.exit_items.filter((i) => config.categories.includes(i.category));
        return scoped.length ? <CategoryChips items={scoped} categories={config.categories} /> : <span title={config.empty}>No items added yet</span>;
      } },
    { key: "state", header: "Status", render: (r) => {
        const d = details[r.id];
        if (!d) return null;
        const { total, done } = exitProgress(d.exit_items.filter((i) => config.categories.includes(i.category)));
        if (!total) return <Badge tone="neutral" size="sm">Not started</Badge>;
        return done === total ? <Badge tone="success" size="sm" dot>Cleared</Badge> : <Badge tone="warning" size="sm" dot>{total - done} pending</Badge>;
      } },
  ];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title={config.title} subtitle={config.subtitle}>
        <DataTable columns={columns} rows={rows} loading={loading} pagination caption={config.title}
          emptyState={{ icon: UserMinus, title: "No exits in progress", text: "Resignations approved by HR appear here until the exit is completed." }}
          rowActions={(r) => <Button size="sm" variant="soft" to={detailPath(r.id, "checklist")}>Open checklist</Button>} />
      </Card>
    </>
  );
};

export default ChecklistTrackingPage;
