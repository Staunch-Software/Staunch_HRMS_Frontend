// Employee view of one resignation: progress tracker, key facts, exit progress and withdraw.
import React, { useState } from "react";
import { Undo2 } from "lucide-react";
import styles from "../Resignation/Resignation.module.css";
import { Alert, Button, Card, useToast } from "../../ui";
import ResignationTracker from "../Resignation/ResignationTracker";
import ResignationFacts from "../Resignation/ResignationFacts";
import ExitProgress from "../Resignation/ExitProgress";
import RemarksModal from "../Resignation/RemarksModal";
import { resignationApiService } from "../../services/resignationApiService";

const OUTCOME_ALERTS = {
  REJECTED_BY_MANAGER: { tone: "danger", title: "Your resignation was rejected by your reporting manager", remarks: (r) => r.manager?.remarks },
  REJECTED_BY_HR: { tone: "danger", title: "Your resignation was rejected by HR", remarks: (r) => r.hr?.remarks },
  WITHDRAWN: { tone: "info", title: "You withdrew this resignation", remarks: (r) => r.withdrawn_reason },
};

const ResignationSnapshot = ({ resignation: r, onUpdated, showReason = true }) => {
  const toast = useToast();
  const [withdrawing, setWithdrawing] = useState(false);
  const outcome = OUTCOME_ALERTS[r.status];

  const withdraw = async (remarks) => {
    const updated = await resignationApiService.me.withdraw(r.id, remarks);
    setWithdrawing(false);
    toast.success("Your resignation has been withdrawn.");
    onUpdated?.(updated);
  };

  return (
    <>
      {outcome && (
        <Alert tone={outcome.tone} title={outcome.title}>{outcome.remarks(r) || "No remarks were given."}</Alert>
      )}
      <div className={styles.twoCol}>
        <Card title="Progress" subtitle="Where your resignation is in the exit process">
          <ResignationTracker stages={r.stages} currentStage={r.current_stage} />
        </Card>
        <div className={styles.body}>
          <Card title="Key details" actions={r.actions?.can_withdraw && (
            <Button size="sm" iconLeft={Undo2} onClick={() => setWithdrawing(true)}>Withdraw</Button>
          )}>
            <ResignationFacts resignation={r} columns={1} />
          </Card>
          {showReason && (
            <Card title="Reason">
              <div className={styles.body}>
                <p className={styles.text}>{r.reason}</p>
                {r.comments && <p className={styles.muted}>Additional comments: {r.comments}</p>}
              </div>
            </Card>
          )}
          <Card title="Handover & exit progress">
            <ExitProgress items={r.exit_items} />
          </Card>
        </div>
      </div>
      {withdrawing && (
        <RemarksModal title="Withdraw your resignation?" subtitle={r.request_no} danger confirmLabel="Withdraw resignation"
          intro="Your resignation will be cancelled and you will continue in your current role. This cannot be undone, but you can submit a new resignation later."
          label="Reason for withdrawing" onConfirm={withdraw} onClose={() => setWithdrawing(false)} />
      )}
    </>
  );
};

export default ResignationSnapshot;
