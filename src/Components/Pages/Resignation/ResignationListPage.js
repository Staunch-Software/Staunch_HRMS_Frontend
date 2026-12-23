import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, Alert, Card, DataTable, SearchInput, Toolbar, formatDate } from "../../../ui";
import { DoorOpen } from "lucide-react";
import useLoader from "../../Resignation/useLoader";
import { RequestStatusPill, StepPill } from "../../Resignation/ResignationPills";
import { detailPath, employeeColumn } from "./resignationShared";
import { resignationApiService } from "../../../services/resignationApiService";

const VIEW_TITLES = {
  all: "All resignation requests",
  pending_manager: "Pending manager approval",
  pending_hr: "Pending HR approval",
  approved: "Approved resignations",
  rejected: "Rejected resignations",
  completed: "Completed exits",
};

const EMPTY_TEXT = {
  pending_manager: "No resignation is waiting for a reporting manager.",
  pending_hr: "No resignation is waiting for HR approval.",
  approved: "No approved resignation has an exit in progress.",
  rejected: "No resignation has been rejected.",
  completed: "No exit has been completed yet.",
};

const COLUMNS = [
  employeeColumn,
  { key: "request_no", header: "Request no.", sortable: true },
  { key: "submitted_at", header: "Submitted", sortable: true, render: (r) => formatDate(r.submitted_at) },
  { key: "proposed_last_working_day", header: "Proposed last day", render: (r) => formatDate(r.proposed_last_working_day) },
  { key: "confirmed_last_working_day", header: "Confirmed last day", render: (r) => formatDate(r.confirmed_last_working_day) },
  { key: "manager", header: "Manager", render: (r) => <StepPill status={r.manager.status} size="sm" /> },
  { key: "hr", header: "HR", render: (r) => <StepPill status={r.hr.status} size="sm" /> },
  { key: "status", header: "Status", minWidth: 200,
    render: (r) => <RequestStatusPill status={r.status} label={r.status_label} /> },
];

const ResignationListPage = ({ view }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(() => resignationApiService.hr.list(view, term), [view, term]);
  const { data, loading, error, reload } = useLoader(load, "Could not load the resignation requests.");
  const rows = data || [];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title={VIEW_TITLES[view]} subtitle={loading ? "Loading..." : `${rows.length} request${rows.length === 1 ? "" : "s"}`}>
        <Toolbar inset>
          <SearchInput value={search} onChange={setSearch} placeholder="Search by employee or request no." width={300} />
        </Toolbar>
        <DataTable stackOnMobile columns={COLUMNS} rows={rows} loading={loading} pagination caption={VIEW_TITLES[view]}
          defaultSort={{ key: "submitted_at", direction: "desc" }}
          onRowClick={(r) => navigate(detailPath(r.id))}
          emptyState={{
            icon: DoorOpen,
            title: term ? "No requests match your search" : "No requests found",
            text: term ? "Try a different name or request number." : EMPTY_TEXT[view] || "Resignations raised by employees appear here.",
          }}
          rowActions={(r) => (
            <>
              {r.documents_pending_my_review > 0 && <Badge tone="warning" size="sm">Letters to approve</Badge>}
              <Button size="sm" variant={r.needs_my_action ? "soft" : "ghost"} to={detailPath(r.id)}>
                {r.needs_my_action ? "Review" : "Open"}
              </Button>
            </>
          )} />
      </Card>
    </>
  );
};

export default ResignationListPage;
