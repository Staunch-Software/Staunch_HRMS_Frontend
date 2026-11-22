import React from "react";
import { Calculator, CheckCircle2, ChevronDown, FileCheck2, FileSpreadsheet, Landmark, Send, Trash2, Upload } from "lucide-react";
import { Button, Dropdown } from "../../../../ui";

const RunHeaderActions = ({
  run, busyAction, canUpload, canCalculate, canApprove, canSubmit, canDelete, onUpload, onCalculate, onApprove, onSubmit,
  onDelete,
}) => {
  const busy = Boolean(busyAction);
  return (
    <>
      {canDelete && (
        <Button variant="ghost" iconLeft={Trash2} loading={busyAction === "delete"} disabled={busy} onClick={onDelete}>
          Delete run
        </Button>
      )}
      {canUpload && (
        <Dropdown
          trigger={
            <Button iconLeft={Upload} iconRight={ChevronDown} disabled={busy}>
              Upload Excel
            </Button>
          }
          items={[
            { label: "Variable inputs", icon: FileSpreadsheet, onClick: () => onUpload("variable-inputs") },
            { label: "Final payroll sheet", icon: FileCheck2, onClick: () => onUpload("final-sheet") },
          ]}
        />
      )}
      {canCalculate && (
        <Button
          variant={canApprove || canSubmit ? "secondary" : "primary"}
          iconLeft={Calculator}
          loading={busyAction === "calculate"}
          disabled={busy}
          onClick={onCalculate}
        >
          {run.status === "Calculated" ? "Recalculate" : "Calculate"}
        </Button>
      )}
      {canSubmit && (
        <Button variant="primary" iconLeft={Send} loading={busyAction === "submit"} disabled={busy} onClick={onSubmit}>
          Submit for approval
        </Button>
      )}
      {canApprove && (
        <Button variant="primary" iconLeft={CheckCircle2} loading={busyAction === "approve"} disabled={busy} onClick={onApprove}>
          Approve
        </Button>
      )}
      {run.status === "Approved" && (
        <Button variant="primary" iconLeft={Landmark} to={`/app/payroll/pay-batch?runId=${run.id}`}>
          Generate bank file
        </Button>
      )}
    </>
  );
};

export default RunHeaderActions;
