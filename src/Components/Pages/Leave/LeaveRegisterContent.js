import React, { useState } from "react";
import { CalendarDays, Clock, House } from "lucide-react";
import PageHeader from "../../../ui/PageHeader";
import Card from "../../../ui/Card";
import SegmentedControl from "../../../ui/SegmentedControl";
import { useEmployees } from "./LeaveShared";
import RecordLeaveForm from "./RecordLeaveForm";
import RecordPermissionForm from "./RecordPermissionForm";
import RecordWfhForm from "./RecordWfhForm";
import { useLeaveTypes } from "../../../Contexts/LeaveTypesContext";

const MODES = [
  { value: "leave", label: "Leave", icon: CalendarDays },
  { value: "permission", label: "Permission", icon: Clock },
  { value: "wfh", label: "WFH", icon: House },
];

const TITLES = {
  leave: "Record leave on behalf of an employee",
  permission: "Record permission on behalf of an employee",
  wfh: "Record work from home on behalf of an employee",
};

const SUBTITLES = {
  leave: "Recorded leave is approved immediately and may be backdated. Notice-period and minimum-notice rules give warnings instead of blocking.",
  permission: "Recorded permissions are approved immediately.",
  wfh: "Recorded WFH is approved immediately and may be backdated. Approved WFH days count as present without a punch.",
};

const LeaveRegisterContent = () => {
  const { leaveTypes } = useLeaveTypes();
  const employees = useEmployees();
  const [mode, setMode] = useState("leave");

  return (
    <>
      <PageHeader subtitle="Record leave, permission or work from home for an employee, including past dates." />
      <Card
        title={TITLES[mode]}
        subtitle={SUBTITLES[mode]}
        actions={<SegmentedControl size="sm" ariaLabel="Record" options={MODES} value={mode} onChange={setMode} />}
      >
        {mode === "leave" && <RecordLeaveForm employees={employees} leaveTypes={leaveTypes} />}
        {mode === "permission" && <RecordPermissionForm employees={employees} />}
        {mode === "wfh" && <RecordWfhForm employees={employees} />}
      </Card>
    </>
  );
};

export default LeaveRegisterContent;
