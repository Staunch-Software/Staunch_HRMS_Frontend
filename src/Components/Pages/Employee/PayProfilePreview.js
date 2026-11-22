// "What would this employee be paid?" for the values on the Salary step (full month, saved group definition).
import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { Alert, Button, KeyValue, formatCurrency } from "../../../ui";
import { payGroupApiService } from "../../../services/payGroupApiService";
import { formToTestProfile } from "./payProfileForm";
import styles from "./SalaryDetails.module.css";

const currentMonth = () => new Date().toISOString().slice(0, 7);

const PayProfilePreview = ({ group, data }) => {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await payGroupApiService.testPayGroup(group.id, {
        profile: formToTestProfile(data, group), inputs: {}, month: currentMonth(), include_tds: false,
      });
      if (res.ok) setResult(res);
      else setError(res.error?.message || "The pay could not be calculated with these values.");
    } catch (err) {
      setError(err.message || "The preview could not be calculated.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.previewBar}>
        <Button size="sm" iconLeft={Calculator} loading={busy} onClick={run}>Preview monthly pay</Button>
        <span className={styles.note}>Full month, no LOP or overtime, before TDS. Nothing is saved.</span>
      </div>
      {error && <Alert tone="danger" title="These values cannot be calculated">{error}</Alert>}
      {result && (
        <KeyValue
          columns={4}
          items={[
            { label: "Gross", value: formatCurrency(result.totals.gross) },
            { label: "Deductions", value: formatCurrency(result.totals.total_deductions) },
            { label: "Net pay", value: formatCurrency(result.totals.net_pay) },
            { label: "Employer cost", value: formatCurrency(result.totals.employer_cost) },
          ]}
        />
      )}
    </div>
  );
};

export default PayProfilePreview;
