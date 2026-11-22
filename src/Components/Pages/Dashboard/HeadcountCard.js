import React from "react";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import DonutChart from "../../../ui/charts/DonutChart";
import { formatNumber } from "../../../ui/format";

const HeadcountCard = ({ headcount, loading }) => {
  const rows = headcount?.by_department || [];
  return (
    <Card
      title="Headcount by department"
      subtitle="Active employees"
      actions={<Button variant="link" size="sm" to="/app/organisation/departments">Departments</Button>}
    >
      <DonutChart
        labels={rows.map((r) => r.department)}
        data={rows.map((r) => r.count)}
        centerValue={formatNumber(headcount?.active ?? 0)}
        centerLabel="Employees"
        valueFormat={formatNumber}
        size={156}
        legend="bottom"
        loading={loading}
        emptyText="Add employees to see the split by department."
        ariaLabel="Active employees by department"
      />
    </Card>
  );
};

export default HeadcountCard;
