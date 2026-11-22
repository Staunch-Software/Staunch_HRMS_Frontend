import React, { useState } from "react";
import { Alert, Button } from "../../../../ui";
import styles from "../PayrollRunDetailPage.module.css";

const LIMIT = 6;

const IssueList = ({ items }) => {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, LIMIT);
  return (
    <>
      <ul className={styles.issueList}>
        {shown.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
      {items.length > LIMIT && (
        <Button variant="link" size="sm" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show fewer" : `Show all ${items.length}`}
        </Button>
      )}
    </>
  );
};

const RunIssues = ({ run, error, onRetry, blockingIssues, duplicateWarnings }) => (
  <>
    {error && (
      <Alert tone="danger" title="Could not load this run" action={<Button size="sm" onClick={onRetry}>Try again</Button>}>
        {error}
      </Alert>
    )}
    {run.status === "Failed" && run.errorMessage && (
      <Alert tone="danger" title="Calculation failed">
        {run.errorMessage}
      </Alert>
    )}
    {blockingIssues.length > 0 && (
      <Alert tone="danger" title={`Approval is blocked until these are fixed (${blockingIssues.length})`}>
        <IssueList items={blockingIssues} />
      </Alert>
    )}
    {duplicateWarnings.length > 0 && (
      <Alert tone="warning" title="Shared bank accounts - not blocking">
        <IssueList items={duplicateWarnings} />
      </Alert>
    )}
  </>
);

export default RunIssues;
