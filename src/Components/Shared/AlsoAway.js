// "Also away on these dates" for an approve dialog: colleagues with leave
// (approved or pending) overlapping the request. Renders nothing otherwise.
import React, { useEffect, useState } from "react";
import { Users } from "lucide-react";
import Alert from "../../ui/Alert";
import { awayList, teamCalendarApiService } from "../../services/teamCalendarApiService";

const AlsoAway = ({ scope, employeeId, from, to }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!from || !employeeId) return undefined;
    let alive = true;
    const range = { from, to: to || from };
    const call = scope === "hr"
      ? teamCalendarApiService.hr({ ...range, sameDepartmentAs: employeeId })
      : teamCalendarApiService.me(range);
    call.then((data) => alive && setItems(awayList(data, employeeId))).catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [scope, employeeId, from, to]);

  if (!items.length) return null;
  return (
    <Alert tone="info" icon={Users} title="Also away on these dates">
      {items.map((item) => item.text).join("; ")}
    </Alert>
  );
};

export default AlsoAway;
