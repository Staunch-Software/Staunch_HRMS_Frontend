// Error / warning summary of the last validation; each item jumps to its tab (and line).
import React, { useState } from "react";
import { Alert, Button } from "../../../../ui";
import { parseIssuePath, tabForIssue } from "./definitionUtils";
import styles from "./PayGroups.module.css";

const SECTION_LABELS = {
  lines: "Line",
  constants: "Rate",
  lookups: "Table",
  employee_fields: "Employee field",
};

export const describeIssue = (issue, draft) => {
  const { section, index, field } = parseIssuePath(issue.path);
  const label = SECTION_LABELS[section];
  if (!label) return { where: section.replace(/_/g, " "), message: issue.message };
  const item = index !== null ? draft?.[section]?.[index] : null;
  const name = issue.line || item?.code || (index !== null ? `#${index + 1}` : "");
  const fieldText = field && field !== "code" ? ` ${field.replace(/_/g, " ")}` : "";
  const pos = issue.position ? `, character ${issue.position}` : "";
  return { where: `${label} ${name}${fieldText}${pos}`.trim(), message: issue.message };
};

const IssueList = ({ issues, draft, onGo, limit }) => (
  <ul className={styles.issueList}>
    {issues.slice(0, limit).map((issue, i) => {
      const { where, message } = describeIssue(issue, draft);
      return (
        <li key={`${issue.path}-${i}`}>
          <button type="button" className={styles.issueLink} onClick={() => onGo(tabForIssue(issue), parseIssuePath(issue.path).index)}>
            {where}
          </button>
          : {message}
        </li>
      );
    })}
  </ul>
);

const ValidationSummary = ({ validation, draft, onGo }) => {
  const [showAll, setShowAll] = useState(false);
  const { errors, warnings, failed } = validation;
  const limit = showAll ? Infinity : 5;
  const more = (list) =>
    list.length > 5 && (
      <Button variant="link" size="sm" onClick={() => setShowAll((v) => !v)}>
        {showAll ? "Show fewer" : `Show all ${list.length}`}
      </Button>
    );
  return (
    <>
      {failed && <Alert tone="warning" title="Could not check the formulas">{failed}</Alert>}
      {errors.length > 0 && (
        <Alert tone="danger" title={`Fix ${errors.length} error${errors.length === 1 ? "" : "s"} before saving`}>
          <IssueList issues={errors} draft={draft} onGo={onGo} limit={limit} />
          {more(errors)}
        </Alert>
      )}
      {warnings.length > 0 && (
        <Alert tone="warning" title={`${warnings.length} warning${warnings.length === 1 ? "" : "s"}`}>
          <IssueList issues={warnings} draft={draft} onGo={onGo} limit={limit} />
          {more(warnings)}
        </Alert>
      )}
    </>
  );
};

export default ValidationSummary;
