import React from "react";
import { Copy, MoreHorizontal, PencilRuler, Plus, Power, Wallet } from "lucide-react";
import { Badge, Button, DataTable, Dropdown, IconButton, StatusPill, formatDate, formatNumber } from "../../../../ui";
import { ATTENDANCE_SOURCE_LABELS } from "../../../../services/payGroupApiService";
import styles from "./PayGroups.module.css";

const columns = [
  {
    key: "name",
    header: "Pay group",
    sortable: true,
    render: (g) => (
      <span className={styles.nameCell}>
        <span className={styles.nameText}>{g.name}</span>
        <span className={styles.codeText}>{g.code}</span>
      </span>
    ),
  },
  { key: "employeesCount", header: "Employees", align: "right", sortable: true, render: (g) => formatNumber(g.employeesCount) },
  { key: "linesCount", header: "Lines", align: "right", sortable: true },
  {
    key: "version",
    header: "Version",
    sortable: true,
    render: (g) => (
      <span className={styles.versionCell}>
        v{g.version}
        <span className={styles.metaText}>{formatDate(g.updatedAt)}</span>
      </span>
    ),
  },
  {
    key: "attendanceSource",
    header: "Attendance",
    sortable: true,
    render: (g) => ATTENDANCE_SOURCE_LABELS[g.attendanceSource] || g.attendanceSource || "-",
  },
  {
    key: "tdsEnabled",
    header: "TDS",
    render: (g) => <Badge tone={g.tdsEnabled ? "primary" : "neutral"} size="sm">{g.tdsEnabled ? "On" : "Off"}</Badge>,
  },
  {
    key: "isActive",
    header: "Status",
    sortable: true,
    render: (g) => <StatusPill status={g.isActive ? "Active" : "Inactive"} size="sm" />,
  },
];

const PayGroupsTable = ({ groups, loading, onOpen, onDuplicate, onSetActive, onNew }) => (
  <DataTable
    columns={columns}
    rows={groups}
    loading={loading}
    caption="Pay groups"
    defaultSort={{ key: "name", direction: "asc" }}
    pagination={{ pageSize: 25 }}
    onRowClick={onOpen}
    rowActions={(g) => (
      <Dropdown
        trigger={<IconButton icon={MoreHorizontal} label={`Actions for ${g.name}`} size="sm" />}
        items={[
          { label: "Open builder", icon: PencilRuler, onClick: () => onOpen(g) },
          { label: "Duplicate", icon: Copy, onClick: () => onDuplicate(g) },
          { divider: true },
          g.isActive
            ? { label: "Deactivate", icon: Power, danger: true, onClick: () => onSetActive(g, false) }
            : { label: "Activate", icon: Power, onClick: () => onSetActive(g, true) },
        ]}
      />
    )}
    emptyState={{
      icon: Wallet,
      title: "No pay groups found",
      text: "Create a pay group to define how a set of employees is paid.",
      action: <Button size="sm" variant="primary" iconLeft={Plus} onClick={onNew}>New pay group</Button>,
    }}
  />
);

export default PayGroupsTable;
