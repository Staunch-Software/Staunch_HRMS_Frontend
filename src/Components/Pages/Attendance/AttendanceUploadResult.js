// Step 3 of the upload: what was saved and which rows were skipped.
import React from "react";
import styles from "./AttendanceUploadModal.module.css";
import Alert from "../../../ui/Alert";

const AttendanceUploadResult = ({ result }) => (
  <div className={styles.stack}>
    <Alert tone="success" title={`Upload saved for ${result.month}.`}>
      <ul className={styles.resultList}>
        <li>{result.committedRows} row(s) applied</li>
        {result.kind === "SITE_MONTHLY" ? (
          <li>
            Monthly inputs: {result.inputsCreated} created, {result.inputsUpdated} updated, {result.inputsUnchanged} unchanged
          </li>
        ) : (
          <li>
            Day corrections: {result.overridesCreated} new, {result.overridesReplaced} replaced,{" "}
            {result.overridesUnchanged} already up to date
          </li>
        )}
      </ul>
    </Alert>
    {result.skipped.length > 0 && (
      <div>
        <h4 className={styles.sectionTitle}>Skipped rows ({result.skipped.length})</h4>
        <ul className={styles.skippedList}>
          {result.skipped.map((s) => (
            <li key={s.rowNumber}>
              <strong>Row {s.rowNumber}</strong> {s.excelName ? `(${s.excelName})` : s.excelId ? `(${s.excelId})` : ""}:{" "}
              {s.reason}
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

export default AttendanceUploadResult;
