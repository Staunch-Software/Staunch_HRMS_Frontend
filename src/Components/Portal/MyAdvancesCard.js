// Employee portal: read-only list of the caller's salary advances; hidden when there are none.
import React, { useEffect, useState } from "react";
import { Card, DataTable, StatusPill, formatCurrency, formatDate } from "../../ui";
import { salaryAdvanceApiService } from "../../services/salaryAdvanceApiService";

const formatMonth = (month) => (month ? formatDate(`${month}-01`, "month") : "-");

const MyAdvancesCard = () => {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    let alive = true;
    salaryAdvanceApiService
      .listMine()
      .then((list) => alive && setRows(Array.isArray(list) ? list : []))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  if (!rows.length) return null;

  const columns = [
    { key: "given_on", header: "Given on", render: (r) => formatDate(r.given_on) },
    { key: "reason", header: "Reason" },
    { key: "amount", header: "Amount", align: "right", render: (r) => formatCurrency(r.amount) },
    { key: "installment_amount", header: "Monthly", align: "right", render: (r) => formatCurrency(r.installment_amount) },
    { key: "recovered", header: "Recovered", align: "right", render: (r) => formatCurrency(r.recovered) },
    { key: "outstanding", header: "Outstanding", align: "right", render: (r) => <strong>{formatCurrency(r.outstanding)}</strong> },
    { key: "next_recovery_month", header: "Next deduction", render: (r) => formatMonth(r.next_recovery_month) },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
  ];

  return (
    <Card
      padding="none"
      title="My advances"
      subtitle="Salary advances are recovered from your monthly pay as Salary advance recovery."
    >
      <DataTable columns={columns} rows={rows} caption="My salary advances" />
    </Card>
  );
};

export default MyAdvancesCard;
