import React, { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, ListChecks, LogOut, Plus } from "lucide-react";
import { Alert, Button, Card, DataTable, EmptyState, PageHeader, Page, Skeleton, Tabs, formatDate } from "../../ui";
import useLoader from "../Resignation/useLoader";
import { RequestStatusPill } from "../Resignation/ResignationPills";
import ResignationSnapshot from "./ResignationSnapshot";
import MyResignationDocuments from "./MyResignationDocuments";
import { isOpenStatus, resignationApiService } from "../../services/resignationApiService";

const COLUMNS = [
  { key: "request_no", header: "Request no.", sortable: true },
  { key: "submitted_at", header: "Submitted", sortable: true, render: (r) => formatDate(r.submitted_at) },
  { key: "proposed_last_working_day", header: "Proposed last day", render: (r) => formatDate(r.proposed_last_working_day) },
  { key: "confirmed_last_working_day", header: "Confirmed last day", render: (r) => formatDate(r.confirmed_last_working_day) },
  { key: "status", header: "Status", minWidth: 180, render: (r) => <RequestStatusPill status={r.status} label={r.status_label} /> },
];

const latestOf = (list) =>
  list.find((r) => isOpenStatus(r.status)) ||
  [...list].sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at)))[0];

const ResignationDashboardPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");

  const load = useCallback(async () => {
    const list = (await resignationApiService.me.list()) || [];
    const featured = latestOf(list);
    const detail = featured ? await resignationApiService.me.get(featured.id) : null;
    return { list, detail };
  }, []);
  const { data, loading, error, reload, setData } = useLoader(load, "Could not load your resignation details.");

  const list = useMemo(() => data?.list || [], [data]);
  const detail = data?.detail || null;
  const open = list.find((r) => isOpenStatus(r.status));

  const raise = (
    <Button variant="primary" iconLeft={Plus} to="/portal/resignation/new" disabled={Boolean(open) || loading}>
      Raise resignation
    </Button>
  );

  return (
    <Page>
      <PageHeader
        subtitle="Submit your resignation, follow its approval and exit progress, and download your letters."
        actions={raise}
      />
      {open && (
        <Alert tone="info" title="You already have an open resignation">
          Request {open.request_no} is in progress. You can raise a new resignation only after it is rejected,
          withdrawn or your exit is completed.
        </Alert>
      )}
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Tabs ariaLabel="Resignation sections" value={tab} onChange={setTab} items={[
        { value: "overview", label: "Overview", icon: LogOut },
        { value: "requests", label: "My resignation requests", icon: ListChecks, count: loading ? undefined : list.length },
        { value: "documents", label: "My documents", icon: FileText },
      ]} />

      {tab === "overview" && (loading ? (
        <Card><Skeleton lines={6} /></Card>
      ) : detail ? (
        <ResignationSnapshot resignation={detail} onUpdated={(updated) => { setData({ list, detail: updated }); reload(); }} />
      ) : (
        !error && (
          <Card>
            <EmptyState icon={LogOut} title="No resignation submitted"
              text="When you resign, you can track every approval and exit step from here."
              action={<Button variant="primary" iconLeft={Plus} to="/portal/resignation/new">Raise resignation</Button>} />
          </Card>
        )
      ))}

      {tab === "requests" && (
        <Card padding="none">
          <DataTable columns={COLUMNS} rows={list} loading={loading} caption="My resignation requests" pagination
            defaultSort={{ key: "submitted_at", direction: "desc" }}
            onRowClick={(r) => navigate(`/portal/resignation/${r.id}`)}
            emptyState={{ icon: ListChecks, title: "No resignation requests", text: "Requests you raise will be listed here." }}
            rowActions={(r) => <Button size="sm" variant="ghost" to={`/portal/resignation/${r.id}`}>View</Button>} />
        </Card>
      )}

      {tab === "documents" && (loading ? <Card><Skeleton lines={4} /></Card> : <MyResignationDocuments resignation={detail} />)}
    </Page>
  );
};

export default ResignationDashboardPage;
