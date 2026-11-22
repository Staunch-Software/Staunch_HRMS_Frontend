// Type-ahead employee search over a preloaded list (employeeApiService.getEmployees shape).
import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import styles from "./EmployeeSearchPicker.module.css";
import TextInput from "../../../ui/TextInput";

export const employeeLabel = (e) => `${e.firstName || ""} ${e.lastName || ""}`.trim() + ` (${e.employeeId})`;

const EmployeeSearchPicker = ({
  employees,
  onPick,
  placeholder = "Search employee by name or ID...",
  autoFocus = false,
  size = "md",
  id,
  ...rest
}) => {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return employees
      .filter((e) => `${e.firstName || ""} ${e.lastName || ""} ${e.employeeId || ""}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [employees, query]);

  return (
    <div className={styles.picker}>
      <TextInput
        id={id}
        size={size}
        iconLeft={Search}
        placeholder={placeholder}
        value={query}
        autoFocus={autoFocus}
        data-autofocus={autoFocus || undefined}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={rest["aria-label"] || "Search employee"}
        aria-describedby={rest["aria-describedby"]}
      />
      {matches.length > 0 && (
        <ul className={styles.list} role="listbox" aria-label="Matching employees">
          {matches.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                role="option"
                aria-selected="false"
                className={styles.option}
                onClick={() => {
                  onPick({ employeeId: Number(e.id), employeeCode: e.employeeId, label: employeeLabel(e) });
                  setQuery("");
                }}
              >
                <span className={styles.name}>
                  {e.firstName} {e.lastName}
                </span>
                <span className={styles.meta}>
                  {e.employeeId}
                  {e.status !== "Active" ? ` · ${e.status}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default EmployeeSearchPicker;
