// HR: everyone's leave, WFH and permissions for a month, optionally one department.
import React, { useCallback, useEffect, useState } from "react";
import { PageHeader, Select } from "../../../ui";
import styles from "./LeaveRequests.module.css";
import TeamCalendarGrid from "../../Shared/TeamCalendarGrid";
import { apiGet } from "../../../services/apiClient";
import { monthKey, teamCalendarApiService } from "../../../services/teamCalendarApiService";

const TeamCalendarContent = () => {
  const [month, setMonth] = useState(monthKey);
  const [departmentId, setDepartmentId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGet("/departments")
      .then((rows) => setDepartments([...(rows || [])].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    teamCalendarApiService
      .hr({ month, departmentId })
      .then((result) => {
        if (!alive) return;
        setData(result);
        setError("");
      })
      .catch((err) => alive && setError(err.message || "Failed to load the calendar."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, departmentId]);

  useEffect(() => load(), [load]);

  const filters = (
    <div className={styles.toolbarSelect}>
      <Select size="sm" aria-label="Department" placeholder="All departments" isClearable value={departmentId}
        options={departments.map((d) => ({ value: d.id, label: d.name }))} onChange={(v) => setDepartmentId(v ?? null)} />
    </div>
  );

  return (
    <>
      <PageHeader subtitle="Approved and pending leave, work from home and permissions of active employees. Striped entries are still pending." />
      <TeamCalendarGrid data={data} loading={loading} error={error} onRetry={load} month={month}
        onMonthChange={setMonth} filters={filters} emptyText="No active employees in this department." />
    </>
  );
};

export default TeamCalendarContent;
