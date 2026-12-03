// "N employees need attention" banner from the employee data check; hidden when all is well.
import React, { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import Alert from "../../../ui/Alert";
import Button from "../../../ui/Button";
import { getDataCheck } from "../../../services/reportsApiService";

const DataCheckCard = () => {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getDataCheck()
      .then((data) => !cancelled && setSummary(data.summary))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const count = summary?.employees_with_issues || 0;
  if (!count) return null;
  const blocking = summary.employees_blocking || 0;
  return (
    <Alert
      tone={blocking ? "warning" : "info"}
      icon={ClipboardCheck}
      title={`${count} employee${count === 1 ? "" : "s"} need${count === 1 ? "s" : ""} attention`}
      action={<Button size="sm" to="/app/data-check">Review</Button>}
    >
      {blocking
        ? `${blocking} with details missing that stop payroll or the bank transfer (pay group, joining date or bank account).`
        : "Missing details such as PAN, UAN, email or department."}
    </Alert>
  );
};

export default DataCheckCard;
