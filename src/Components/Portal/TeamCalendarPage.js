// Manager's month view of the team's leave, WFH and permissions.
import React, { useCallback, useEffect, useState } from "react";
import PageHeader, { Page } from "../../ui/PageHeader";
import TeamCalendarGrid from "../Shared/TeamCalendarGrid";
import { monthKey, teamCalendarApiService } from "../../services/teamCalendarApiService";

const TeamCalendarPage = () => {
  const [month, setMonth] = useState(monthKey);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    teamCalendarApiService
      .me({ month })
      .then((result) => {
        if (!alive) return;
        setData(result);
        setError("");
      })
      .catch((err) => alive && setError(err.message || "Failed to load the team calendar."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month]);

  useEffect(() => load(), [load]);

  return (
    <Page>
      <PageHeader subtitle="Who in your team is on leave, working from home or on permission. Striped entries are still pending." />
      <TeamCalendarGrid data={data} loading={loading} error={error} onRetry={load} month={month}
        onMonthChange={setMonth} emptyText="Your team has no active members." />
    </Page>
  );
};

export default TeamCalendarPage;
