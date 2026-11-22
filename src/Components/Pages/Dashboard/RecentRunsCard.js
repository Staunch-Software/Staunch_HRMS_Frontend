import React from "react";
import { useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";
import styles from "../Dashboard.module.css";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import DataTable from "../../../ui/DataTable";
import { StatusPill } from "../../../ui/Badge";
import { formatCurrency, formatNumber } from "../../../ui/format";

const COLUMNS = [
  {
    key: "pay_group",
    header: "Run",
    sortable: true,
    render: (run) => (
      <span className={styles.runName}>
        <span className={styles.runGroup}>{run.pay_group}</span>
        <span className={styles.runId}>Run #{run.id}</span>
      </span>
    ),
  },
  { key: "period_end", header: "Period", sortable: true, render: (run) => run.period_label },
  { key: "employees", header: "Employees", align: "right", sortable: true, render: (run) => formatNumber(run.employees) },
  { key: "net", header: "Net pay", align: "right", sortable: true, render: (run) => formatCurrency(run.net) },
  { key: "status", header: "Status", sortable: true, render: (run) => <StatusPill status={run.status} /> },
];

const RecentRunsCard = ({ runs = [], loading }) => {
  const navigate = useNavigate();
  return (
    <Card
      title="Recent payroll runs"
      subtitle="Latest six runs across pay groups"
      padding="none"
      actions={<Button variant="secondary" size="sm" to="/app/payroll/run-payroll">View all</Button>}
    >
      <DataTable
        columns={COLUMNS}
        rows={runs}
        loading={loading}
        skeletonRows={4}
        onRowClick={(run) => navigate(`/app/payroll/run-payroll/${run.id}`)}
        caption="Recent payroll runs"
        emptyState={{
          icon: Wallet,
          title: "No payroll runs yet",
          text: "Start a run to calculate pay for a pay group.",
          action: <Button size="sm" variant="primary" to="/app/payroll/run-payroll">Run payroll</Button>,
        }}
      />
    </Card>
  );
};

export default RecentRunsCard;
