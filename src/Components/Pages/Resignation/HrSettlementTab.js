import React from "react";
import { Banknote } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState, KeyValue, formatCurrency, formatDate } from "../../../ui";
import { settlementStartPath } from "./resignationShared";

const HrSettlementTab = ({ resignation: r }) => {
  const s = r.final_settlement;
  if (s) {
    return (
      <Card title="Final settlement" actions={<Button size="sm" variant="primary" to={`/app/payroll/final-settlements/${s.id}`}>Open settlement</Button>}>
        <KeyValue columns={2} items={[
          { label: "Status", value: <Badge tone={s.status === "PAID" ? "success" : "info"} dot>{s.status_label}</Badge> },
          { label: "Last working day", value: formatDate(s.last_working_day) },
          { label: "Net payable", value: formatCurrency(s.net_payable) },
          { label: "Paid on", value: formatDate(s.paid_on) },
        ]} />
      </Card>
    );
  }
  const canStart = r.actions?.can_start_settlement;
  return (
    <Card title="Final settlement">
      {r.status !== "HR_APPROVED" && r.status !== "EXIT_COMPLETED" && (
        <Alert tone="info">The final settlement can be started after HR approves the resignation.</Alert>
      )}
      <EmptyState compact icon={Banknote} title="No final settlement yet"
        text="The settlement is prepared in Payroll with the confirmed last working day and notice period of this resignation."
        action={<Button variant="primary" disabled={!canStart} to={settlementStartPath(r.employee.id)}>Start final settlement</Button>} />
    </Card>
  );
};

export default HrSettlementTab;
