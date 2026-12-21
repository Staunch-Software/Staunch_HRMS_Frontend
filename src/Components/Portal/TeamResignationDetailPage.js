import React, { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, X } from "lucide-react";
import styles from "../Resignation/Resignation.module.css";
import { Alert, Avatar, Button, Card, KeyValue, Page, PageHeader, Skeleton, formatDate, useToast } from "../../ui";
import useLoader from "../Resignation/useLoader";
import ResignationTracker from "../Resignation/ResignationTracker";
import ResignationFacts from "../Resignation/ResignationFacts";
import ResignationEvents from "../Resignation/ResignationEvents";
import RemarksModal from "../Resignation/RemarksModal";
import TeamResignationDocuments from "./TeamResignationDocuments";
import { resignationApiService } from "../../services/resignationApiService";

const TeamResignationDetailPage = () => {
  const { id } = useParams();
  const toast = useToast();
  const [decision, setDecision] = useState(null);
  const load = useCallback(() => resignationApiService.team.get(id), [id]);
  const { data: r, loading, error, reload, setData } = useLoader(load, "Could not load this resignation.");

  const decide = async (remarks) => {
    const approve = decision === "approve";
    const api = resignationApiService.team;
    const updated = approve ? await api.approve(r.id, remarks) : await api.reject(r.id, remarks);
    setDecision(null);
    toast.success(approve ? `Approved. ${r.employee.name}'s resignation now goes to HR.` : `Rejected ${r.employee.name}'s resignation.`);
    setData(updated);
  };

  const canDecide = Boolean(r?.actions?.can_decide);
  const emp = r?.employee;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Resignation approvals", to: "/portal/team-resignations" }, { label: r ? r.request_no : "Request" }]}
        subtitle={emp ? `${emp.name} (${emp.code})` : undefined}
        actions={canDecide && (
          <>
            <Button variant="danger" iconLeft={X} onClick={() => setDecision("reject")}>Reject</Button>
            <Button variant="primary" iconLeft={Check} onClick={() => setDecision("approve")}>Approve</Button>
          </>
        )}
      />
      {error && <Alert tone="danger" title="Could not load the request" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && !r && <Card><Skeleton lines={8} /></Card>}
      {r && (
        <>
          {canDecide && (
            <Alert tone="info" title="Your decision is needed">
              Approving sends the resignation to HR for the final approval. A rejection ends the request and
              needs a reason.
            </Alert>
          )}
          <div className={styles.twoCol}>
            <div className={styles.body}>
              <Card title="Employee">
                <div className={styles.body}>
                  <Avatar name={emp.name} size="lg" />
                  <KeyValue items={[
                    { label: "Name", value: emp.name },
                    { label: "Employee ID", value: emp.code },
                    { label: "Department", value: emp.department },
                    { label: "Designation", value: emp.designation },
                    { label: "Reporting manager", value: emp.reporting_manager_name },
                    { label: "Date of joining", value: formatDate(emp.date_of_joining) },
                  ]} />
                </div>
              </Card>
              <Card title="Resignation request">
                <div className={styles.body}>
                  <ResignationFacts resignation={r} />
                  <div>
                    <div className={styles.muted}>Reason</div>
                    <p className={styles.text}>{r.reason}</p>
                  </div>
                  {r.comments && (
                    <div>
                      <div className={styles.muted}>Additional comments</div>
                      <p className={styles.text}>{r.comments}</p>
                    </div>
                  )}
                </div>
              </Card>
              <TeamResignationDocuments resignation={r} onUpdated={setData} />
            </div>
            <div className={styles.body}>
              <Card title="Progress"><ResignationTracker stages={r.stages} currentStage={r.current_stage} /></Card>
              <Card title="Approval history"><ResignationEvents events={r.events} /></Card>
            </div>
          </div>
        </>
      )}
      {decision && (
        <RemarksModal
          title={decision === "approve" ? "Approve this resignation?" : "Reject this resignation?"}
          subtitle={`${emp.name} (${emp.code}) Â· ${r.request_no}`}
          intro={decision === "approve"
            ? "The request goes to HR for the final approval."
            : "The employee is told that the resignation was rejected, along with your reason."}
          required={decision === "reject"} danger={decision === "reject"}
          label={decision === "approve" ? "Remarks" : "Reason for rejection"}
          confirmLabel={decision === "approve" ? "Approve" : "Reject resignation"}
          onConfirm={decide} onClose={() => setDecision(null)} />
      )}
    </Page>
  );
};

export default TeamResignationDetailPage;
