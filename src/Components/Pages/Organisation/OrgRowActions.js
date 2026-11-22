// Row menu for departments and designations: edit (when onEdit is given), set active / inactive and delete.
import React from "react";
import { CircleCheck, CircleSlash, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Dropdown from "../../../ui/Dropdown";
import IconButton from "../../../ui/IconButton";

const OrgRowActions = ({ record, name, kind, onStatus, onDelete, onEdit }) => (
  <Dropdown
    trigger={<IconButton icon={MoreHorizontal} label={`Actions for ${name}`} size="sm" />}
    items={[
      onEdit && { label: `Edit ${kind}`, icon: Pencil, onClick: () => onEdit(record) },
      onEdit && { divider: true },
      { section: "Status" },
      record.status !== "Active" && { label: "Set as active", icon: CircleCheck, onClick: () => onStatus(record, "Active") },
      record.status !== "Inactive" && { label: "Set as inactive", icon: CircleSlash, onClick: () => onStatus(record, "Inactive") },
      { divider: true },
      { label: `Delete ${kind}`, icon: Trash2, danger: true, onClick: () => onDelete(record) },
    ]}
  />
);

export default OrgRowActions;
