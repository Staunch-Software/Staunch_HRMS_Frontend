// One-time display of temporary passwords after creating or resetting logins.
import React from "react";
import { Download } from "lucide-react";
import { Alert, Button, DataTable, EmptyState, Modal } from "../../../ui";
import { triggerBlobDownload } from "../../../services/apiClient";
import styles from "./EmployeeLoginsPage.module.css";

// Spreadsheet apps treat a leading = + - @ as a formula.
const csvCell = (value) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCredentials = (credentials) => {
  const lines = [
    ["Employee ID", "Name", "Username", "Temporary Password"],
    ...credentials.map((c) => [c.employee_code, c.name, c.username, c.temporary_password]),
  ].map((row) => row.map(csvCell).join(","));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  triggerBlobDownload(blob, `employee_logins_${stamp}.csv`);
};

const CREATED_COLUMNS = [
  { key: "employee_code", header: "Employee ID", render: (c) => <span className={styles.code}>{c.employee_code}</span> },
  { key: "name", header: "Name" },
  { key: "username", header: "Username", render: (c) => <span className={styles.code}>{c.username}</span> },
  { key: "temporary_password", header: "Temporary password", render: (c) => <span className={styles.password}>{c.temporary_password}</span> },
];

const SKIPPED_COLUMNS = [
  { key: "employee_code", header: "Employee ID", render: (s) => <span className={styles.code}>{s.employee_code || s.employee_id}</span> },
  { key: "name", header: "Name" },
  { key: "reason", header: "Reason" },
];

const CredentialsModal = ({ result, onClose }) => {
  const { created = [], skipped = [] } = result;
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Temporary passwords"
      subtitle={`${created.length} login${created.length === 1 ? "" : "s"} created${skipped.length ? `, ${skipped.length} skipped` : ""}`}
      closeOnOverlay={false}
      closeOnEsc={false}
      footer={
        <>
          {created.length > 0 && (
            <Button iconLeft={Download} onClick={() => downloadCredentials(created)}>
              Download as Excel (CSV)
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className={styles.modalStack}>
        {created.length > 0 ? (
          <>
            <Alert tone="warning" title="Shown only once">
              These passwords cannot be retrieved later. Download or copy them now and share each one privately with
              the employee. Employees must set their own password at first login.
            </Alert>
            <div className={styles.tableFrame}>
              <DataTable columns={CREATED_COLUMNS} rows={created} rowKey="employee_id" dense caption="Temporary passwords" />
            </div>
          </>
        ) : (
          <EmptyState compact title="No new logins were created" />
        )}
        {skipped.length > 0 && (
          <>
            <h3 className={styles.sectionTitle}>Skipped ({skipped.length})</h3>
            <div className={styles.tableFrame}>
              <DataTable columns={SKIPPED_COLUMNS} rows={skipped} rowKey="employee_id" dense caption="Skipped employees" />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default CredentialsModal;
