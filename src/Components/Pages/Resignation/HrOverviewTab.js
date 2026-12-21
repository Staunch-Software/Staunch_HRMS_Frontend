import React, { useState } from "react";
import { Check, X } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Avatar, Button, Card, KeyValue, formatDate, useToast } from "../../../ui";
import ResignationFacts from "../../Resignation/ResignationFacts";
import RemarksModal from "../../Resignation/RemarksModal";
import HrApproveModal from "./HrApproveModal";
import { resignationApiService } from "../../../services/resignationApiService";

const HrOverviewTab = ({ resignation: r, onUpdated }) => {
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const emp = r.employee;
  const canDecide = r.actions?.can_approve || r.actions?.can_reject;

  const reject = async (remarks) => {
    const updated = await resignationApiService.hr.reject(r.id, remarks);
    setModal(null);
    toast.success(`Rejected ${emp.name}'s resignation.`);
    onUpdated(updated);
  };

  return (
    <div className={styles.body}>
      {r.status === "PENDING_MANAGER" && !canDecide && (
        <Alert tone="info" title="Waiting for the reporting manager">
          {r.manager.status === "PENDING"
            ? `${emp.reporting_manager_name || "The reporting manager"} has not decided yet. HR can approve after the manager's approval.`
            : "HR approval opens after the manager's decision."}
        </Alert>
      )}
      {r.status === "PENDING_HR" && !canDecide && (
        <Alert tone="warning">You cannot approve or reject your own resignation.</Alert>
      )}
      {canDecide && (
        <Alert tone="info" title="HR decision needed"
          action={(
            <>
              {r.actions.can_reject && <Button size="sm" variant="danger" iconLeft={X} onClick={() => setModal("reject")}>Reject</Button>}
              {r.actions.can_approve && <Button size="sm" variant="primary" iconLeft={Check} onClick={() => setModal("approve")}>Approve</Button>}
            </>
          )}>
          Approving confirms the last working day and starts the exit process. A rejection needs a reason.
        </Alert>
      )}
      <Card title="Employee">
        <div className={styles.body}>
          <Avatar name={emp.name} size="lg" />
          <KeyValue columns={3} items={[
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
          {r.withdrawn_reason && <p className={styles.muted}>Withdrawn: {r.withdrawn_reason}</p>}
          {r.exit_remarks && <p className={styles.muted}>Exit remarks: {r.exit_remarks}</p>}
        </div>
      </Card>
      {modal === "approve" && (
        <HrApproveModal resignation={r} onClose={() => setModal(null)}
          onDone={(updated) => { setModal(null); toast.success(`Approved ${emp.name}'s resignation.`); onUpdated(updated); }} />
      )}
      {modal === "reject" && (
        <RemarksModal title="Reject this resignation?" subtitle={`${emp.name} (${emp.code}) · ${r.request_no}`}
          intro="The employee is told that the resignation was rejected, along with your reason."
          required danger label="Reason for rejection" confirmLabel="Reject resignation"
          onConfirm={reject} onClose={() => setModal(null)} />
      )}
    </div>
  );
};

export default HrOverviewTab;
