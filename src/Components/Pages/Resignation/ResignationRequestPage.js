import React, { useCallback, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, Card, Page, PageHeader, Skeleton, Tabs, useToast } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import ResignationTracker from "../../Resignation/ResignationTracker";
import ResignationEvents from "../../Resignation/ResignationEvents";
import RemarksModal from "../../Resignation/RemarksModal";
import { RequestStatusPill } from "../../Resignation/ResignationPills";
import HrOverviewTab from "./HrOverviewTab";
import HrChecklistTab from "./HrChecklistTab";
import HrNoticeTab from "./HrNoticeTab";
import HrSettlementTab from "./HrSettlementTab";
import HrDocumentsTab from "./HrDocumentsTab";
import { exitProgress, resignationApiService } from "../../../services/resignationApiService";
import { isModuleOff, useSite } from "../../../services/siteService";

const TAB_KEYS = ["overview", "checklist", "notice", "settlement", "documents", "history"];

const ResignationRequestPage = () => {
  const { id } = useParams();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [completing, setCompleting] = useState(false);
  // Final Settlement is part of Payroll.
  const payrollOff = isModuleOff("payroll", useSite());
  const tabKeys = payrollOff ? TAB_KEYS.filter((key) => key !== "settlement") : TAB_KEYS;
  const tab = tabKeys.includes(params.get("tab")) ? params.get("tab") : "overview";

  const load = useCallback(() => resignationApiService.hr.get(id), [id]);
  const { data: r, loading, error, reload, setData } = useLoader(load, "Could not load this resignation.");

  const completeExit = async (remarks) => {
    const updated = await resignationApiService.hr.completeExit(r.id, remarks);
    setCompleting(false);
    toast.success(`Exit completed for ${r.employee.name}.`);
    setData(updated);
  };

  const inExit = r?.status === "HR_APPROVED";
  const blockers = inExit ? r.exit_blockers || [] : [];
  const checklist = r ? exitProgress(r.exit_items) : { total: 0, done: 0 };
  const tabs = [
    { value: "overview", label: "Overview & approval" },
    { value: "checklist", label: "Exit checklist", count: checklist.total ? `${checklist.done}/${checklist.total}` : undefined },
    { value: "notice", label: "Notice & last day" },
    ...(payrollOff ? [] : [{ value: "settlement", label: "Final settlement" }]),
    { value: "documents", label: "Documents", count: r?.documents?.filter((d) => d.status !== "SUPERSEDED").length || undefined },
    { value: "history", label: "History" },
  ];

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Resignation requests", to: "/app/resignation/all" }, { label: r ? r.request_no : "Request" }]}
        subtitle={r ? `${r.employee.name} (${r.employee.code})${r.employee.department ? ` · ${r.employee.department}` : ""}` : undefined}
        actions={r && (
          <>
            <RequestStatusPill status={r.status} label={r.status_label} />
            {r.actions?.can_complete_exit && (
              <Button variant="primary" iconLeft={CircleCheck} onClick={() => setCompleting(true)}>Complete exit</Button>
            )}
          </>
        )}
      />
      {error && <Alert tone="danger" title="Could not load the request" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && !r && <Card><Skeleton lines={8} /></Card>}
      {r && (
        <>
          {blockers.length > 0 && (
            <Alert tone="warning" title="Before the exit can be completed">
              <ul className={styles.blockers}>{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
            </Alert>
          )}
          <div className={styles.twoCol}>
            <div className={styles.body}>
              <Tabs ariaLabel="Resignation sections" value={tab} onChange={(value) => setParams({ tab: value }, { replace: true })} items={tabs} />
              {tab === "overview" && <HrOverviewTab resignation={r} onUpdated={setData} />}
              {tab === "checklist" && <HrChecklistTab resignation={r} onUpdated={setData} />}
              {tab === "notice" && <HrNoticeTab key={`${r.confirmed_last_working_day}-${r.notice_period_days}-${r.notice_start_date}`} resignation={r} onUpdated={setData} />}
              {tab === "settlement" && <HrSettlementTab resignation={r} />}
              {tab === "documents" && <HrDocumentsTab resignation={r} onUpdated={setData} />}
              {tab === "history" && <Card title="History"><ResignationEvents events={r.events} /></Card>}
            </div>
            <Card title="Progress" subtitle="Resignation and exit stages">
              <ResignationTracker stages={r.stages} currentStage={r.current_stage} />
            </Card>
          </div>
        </>
      )}
      {completing && (
        <RemarksModal title="Complete this exit?" subtitle={`${r.employee.name} (${r.employee.code}) · ${r.request_no}`}
          intro="The exit is marked as completed and the resignation is closed. This cannot be undone."
          confirmLabel="Complete exit" onConfirm={completeExit} onClose={() => setCompleting(false)} />
      )}
    </Page>
  );
};

export default ResignationRequestPage;
