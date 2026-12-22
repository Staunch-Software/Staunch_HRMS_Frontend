// Pieces shared by the HR resignation pages: table cells and per-row detail loading.
import React, { useCallback, useEffect, useState } from "react";
import styles from "../../Resignation/Resignation.module.css";
import { resignationApiService } from "../../../services/resignationApiService";

export const detailPath = (id, tab) => `/app/resignation/request/${id}${tab ? `?tab=${tab}` : ""}`;

// Start a final settlement with the employee preselected (Payroll > Final Settlements).
export const settlementStartPath = (employeeId) => `/app/payroll/final-settlements/new?employee_id=${employeeId}`;

export const EmployeeCell = ({ row }) => (
  <span className={styles.stack}>
    <span className={styles.name}>{row.employee.name}</span>
    <span className={styles.muted}>
      {row.employee.code}{row.employee.department ? ` · ${row.employee.department}` : ""}
    </span>
  </span>
);

export const employeeColumn = {
  key: "employee", header: "Employee", minWidth: 190, sortValue: (r) => r.employee.name,
  render: (r) => <EmployeeCell row={r} />,
};

// Loads the full detail of each listed request (the list rows carry no checklist, letters or
// settlement data), a few at a time. Returns { details: {id: detail}, loading, setDetail }.
const BATCH = 5;

export const useDetails = (rows) => {
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const key = rows.map((r) => r.id).join(",");

  useEffect(() => {
    let alive = true;
    const ids = key ? key.split(",") : [];
    if (!ids.length) {
      setDetails({});
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    (async () => {
      const next = {};
      for (let i = 0; i < ids.length; i += BATCH) {
        await Promise.all(
          ids.slice(i, i + BATCH).map((id) =>
            resignationApiService.hr.get(id).then((d) => { next[id] = d; }).catch(() => { next[id] = null; })
          )
        );
        if (!alive) return;
        setDetails({ ...next });
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [key]);

  const setDetail = useCallback((detail) => setDetails((d) => ({ ...d, [detail.id]: detail })), []);
  return { details, loading, setDetail };
};
