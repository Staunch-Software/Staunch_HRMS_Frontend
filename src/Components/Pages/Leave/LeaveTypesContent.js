// LeaveTypesContent.js - leave types list (Settings > Leave > Leave Types).
import React from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button, Card, DataTable, IconButton, Page, PageHeader, StatusPill, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { useLeaveTypes } from "../../../Contexts/LeaveTypesContext";
import { formatDays } from "../../../services/leaveApiService";
import { TIERED, tierSummary } from "./leaveTypeForm";
import styles from "./LeaveTypes.module.css";

const yesNo = (value) => (value ? "Yes" : <span className={styles.muted}>No</span>);

const COLUMNS = [
  { key: "code", header: "Code", sortable: true, render: (t) => <span className={styles.code}>{t.code}</span> },
  {
    key: "name",
    header: "Name",
    sortable: true,
    minWidth: 200,
    render: (t) => (
      <>
        <span className={styles.name}>{t.name}</span>
        {t.description && <div className={styles.description}>{t.description}</div>}
      </>
    ),
  },
  {
    key: "annual_entitlement",
    header: "Days / year",
    align: "right",
    sortable: true,
    sortValue: (t) => (t.is_paid && t.credit_mode !== TIERED ? Number(t.annual_entitlement) : -1),
    render: (t) => {
      if (!t.is_paid) return "-";
      if (t.credit_mode === TIERED) return <span className={styles.muted}>By service</span>;
      return formatDays(t.annual_entitlement);
    },
  },
  {
    key: "credit_mode",
    header: "Credit",
    minWidth: 180,
    render: (t) => {
      if (t.credit_mode === TIERED) return <span className={styles.tierSummary}>{tierSummary(t.service_tiers || [])}</span>;
      return t.credit_mode === "MONTHLY_ACCRUAL" ? "Monthly accrual" : "Yearly upfront";
    },
  },
  { key: "is_paid", header: "Paid", render: (t) => yesNo(t.is_paid) },
  { key: "allow_half_day", header: "Half day", render: (t) => yesNo(t.allow_half_day) },
  { key: "sandwich_rule", header: "Sandwich rule", render: (t) => yesNo(t.sandwich_rule) },
  { key: "allowed_during_notice", header: "During notice", render: (t) => (t.allowed_during_notice ? "Allowed" : "Not allowed") },
  {
    key: "carry_forward",
    header: "Carry forward",
    render: (t) => {
      if (t.credit_mode === TIERED) return <span className={styles.muted}>By service tier</span>;
      return t.carry_forward ? `Yes${t.carry_forward_limit !== null ? ` (max ${formatDays(t.carry_forward_limit)})` : ""}` : yesNo(false);
    },
  },
  {
    key: "is_active",
    header: "Status",
    sortable: true,
    render: (t) => <StatusPill status={t.is_active ? "Active" : "Inactive"} size="sm" />,
  },
];

const LeaveTypesContent = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const { leaveTypes, loading, error, deleteLeaveType } = useLeaveTypes();
  const needsEntitlement = leaveTypes.some(
    (t) => t.is_active && t.is_paid && t.credit_mode !== TIERED && Number(t.annual_entitlement) === 0
  );

  const remove = async (type) => {
    const ok = await confirm({
      title: `Delete leave type ${type.code}?`,
      message: "Types already used can only be deactivated.",
      confirmLabel: "Delete leave type",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteLeaveType(type.id);
      toast.success(`Leave type ${type.code} deleted.`);
    } catch (err) {
      toast.error(err.message || "Could not delete the leave type.");
    }
  };

  return (
    <Page>
      <PageHeader
        subtitle="Entitlements, credit mode and the rules applied when employees apply."
        actions={<Button variant="primary" iconLeft={Plus} to="/app/settings/leave/leave-types/add">Add leave type</Button>}
      />
      {needsEntitlement && (
        <Alert tone="warning" title="Some paid leave types have 0 days a year">
          The company policy does not state the counts, so enter the real entitlement for each type before running the
          yearly credit in Balances.
        </Alert>
      )}
      {error && <Alert tone="danger" title="Leave types could not be loaded">{error}</Alert>}
      <Card padding="none">
        <DataTable
          columns={COLUMNS}
          rows={leaveTypes}
          loading={loading}
          rowActions={(t) => (
            <>
              <IconButton icon={Pencil} label={`Edit ${t.code}`} size="sm" onClick={() => navigate(`/app/settings/leave/leave-types/${t.id}/edit`)} />
              <IconButton icon={Trash2} label={`Delete ${t.code}`} size="sm" variant="danger" onClick={() => remove(t)} />
            </>
          )}
          emptyState={{
            icon: CalendarClock,
            title: "No leave types yet",
            text: "Add the leave types employees can apply for.",
            action: <Button size="sm" variant="primary" iconLeft={Plus} to="/app/settings/leave/leave-types/add">Add leave type</Button>,
          }}
          caption="Leave types"
        />
      </Card>
      {confirmDialog}
    </Page>
  );
};

export default LeaveTypesContent;
