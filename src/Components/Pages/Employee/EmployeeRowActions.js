// Row menu for the employee list: edit, salary structure, status and delete.
import React from "react";
import { MoreHorizontal, Pencil, Trash2, UserCheck, UserX, Wallet } from "lucide-react";
import Dropdown from "../../../ui/Dropdown";
import IconButton from "../../../ui/IconButton";
import { formatName } from "./employeeListColumns";

const EmployeeRowActions = ({ employee, onSalaryStructure, onStatus, onDelete }) => (
  <Dropdown
    trigger={<IconButton icon={MoreHorizontal} label={`Actions for ${formatName(employee) || employee.employeeId}`} size="sm" />}
    items={[
      { label: "Edit details", icon: Pencil, to: `/app/employee/edit/${employee.id}` },
      { label: "Salary structure", icon: Wallet, onClick: () => onSalaryStructure(employee) },
      { divider: true },
      employee.status !== "Active" && { label: "Set as active", icon: UserCheck, onClick: () => onStatus(employee, "Active") },
      employee.status !== "Inactive" && {
        label: "Set as inactive",
        icon: UserX,
        onClick: () => onStatus(employee, "Inactive"),
      },
      { divider: true },
      { label: "Delete employee", icon: Trash2, danger: true, onClick: () => onDelete(employee) },
    ]}
  />
);

export default EmployeeRowActions;
