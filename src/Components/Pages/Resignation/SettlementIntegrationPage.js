// Final Settlement Integration: approved exits and their settlement; creation and editing stay in Payroll.
import React, { useCallback, useMemo } from "react";
import { UserMinus } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, Skeleton, formatCurrency, formatDate } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import { detailPath, employeeColumn, settlementStartPath, useDetails } from "./resignationShared";
import { resignationApiService } from "../../../services/resignationApiService";

const SettlementIntegrationPage = () => {
  const load = useCallback(() => resignationApiService.hr.list("approved"), []);
  const { data, loading, error, reload } = useLoader(load, "Could not load the approved resignations.");
  const rows = useMemo(() => (data || []).filter((r) => r.status === "HR_APPROVED"), [data]);
  const { details } = useDetails(rows);

  const columns = [
    employeeColumn,
    { key: "request_no", header: "Request no." },
    { key: "confirmed_last_working_day", header: "Last working day",
      render: (r) => formatDate(r.confirmed_last_working_day || r.proposed_last_working_day) },
    { key: "settlement", header: "Settlement status", minWidth: 180, render: (r) => {
        const d = details[r.id];
        if (d === undefined) return <Skeleton width={120} />;
        if (d === null) return <Badge tone="danger" size="sm">Could not load</Badge>;
        return d.final_settlement
          ? <Badge tone={d.final_settlement.status === "PAID" ? "success" : "info"} dot>{d.final_settlement.status_label}</Badge>
          : <Badge tone="neutral" dot>Not started</Badge>;
      } },
    { key: "net", header: "Net payable", align: "right", render: (r) => {
        const s = details[r.id]?.final_settlement;
        return s ? formatCurrency(s.net_payable) : "-";
      } },
  ];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      <Card padding="none" title="Final settlement integration"
        subtitle="The full and final settlement is prepared in Payroll. Start or open it from here for each leaving employee.">
        <DataTable columns={columns} rows={rows} loading={loading} pagination caption="Final settlement of leaving employees"
          emptyState={{ icon: UserMinus, title: "No exits in progress", text: "Resignations approved by HR appear here until the exit is completed." }}
          rowActions={(r) => {
            const d = details[r.id];
            if (!d) return <Button size="sm" variant="ghost" to={detailPath(r.id, "settlement")}>Open request</Button>;
            return d.final_settlement ? (
              <Button size="sm" variant="soft" to={`/app/payroll/final-settlements/${d.final_settlement.id}`}>Open settlement</Button>
            ) : (
              <Button size="sm" variant="primary" disabled={!d.actions?.can_start_settlement}
                to={settlementStartPath(r.employee.id)}>Start settlement</Button>
            );
          }} />
      </Card>
    </>
  );
};

export default SettlementIntegrationPage;
