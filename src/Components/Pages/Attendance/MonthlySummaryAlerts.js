// Page-level problems and warnings of the Monthly Summary.
import React from "react";
import { Link } from "react-router-dom";
import styles from "./MonthlySummaryContent.module.css";
import Alert from "../../../ui/Alert";
import Button from "../../../ui/Button";

const MonthlySummaryAlerts = ({ error, locked, data, onRetry }) => {
  const saturday = data?.saturdayOffWarnings || [];
  const others = (data?.warnings || []).filter((w) => !saturday.includes(w));

  return (
    <>
      {error && (
        <Alert tone="danger" title="Something went wrong" action={<Button size="sm" onClick={onRetry}>Reload</Button>}>
          {error}
        </Alert>
      )}
      {locked && (
        <Alert tone="danger" title="Payroll inputs are Locked - nothing was sent.">
          {locked.message}
        </Alert>
      )}
      {saturday.length > 0 && (
        <Alert tone="warning" title="Saturday off">
          {saturday.map((w) => (
            <div key={w}>{w}</div>
          ))}
          <div className={styles.alertNote}>
            Choose it in <Link to="/app/settings/attendance">Attendance Settings, Saturday off</Link>, then process the month.
          </div>
        </Alert>
      )}
      {others.length > 0 && (
        <Alert tone="warning" title="Check before sending">
          <ul className={styles.alertList}>
            {others.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
    </>
  );
};

export default MonthlySummaryAlerts;
