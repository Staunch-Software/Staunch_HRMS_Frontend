import React from "react";
import { CheckCircle2 } from "lucide-react";
import styles from "../Dashboard.module.css";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import Avatar from "../../../ui/Avatar";
import EmptyState from "../../../ui/EmptyState";
import Skeleton from "../../../ui/Skeleton";
import { StatusPill } from "../../../ui/Badge";
import { formatDate } from "../../../ui/format";

const describe = (item) => {
  if (item.kind === "permission") {
    return `Permission · ${formatDate(item.from_date, "short")} · ${item.minutes} min`;
  }
  const range =
    item.from_date === item.to_date
      ? formatDate(item.from_date, "short")
      : `${formatDate(item.from_date, "short")} – ${formatDate(item.to_date, "short")}`;
  const days = item.days === 1 ? "1 day" : `${item.days} days`;
  return `${item.type} · ${range} · ${days}`;
};

const PendingApprovalsCard = ({ pending, loading }) => {
  const items = pending?.items || [];
  const subtitle = pending
    ? `${pending.total} waiting · ${pending.pending_hr} with HR, ${pending.pending_manager} with managers`
    : "Leave and permission requests";

  return (
    <Card
      title="Pending approvals"
      subtitle={loading ? "Leave and permission requests" : subtitle}
      actions={<Button variant="link" size="sm" to="/app/leave/requests">Review all</Button>}
    >
      {loading && (
        <ul className={styles.approvals}>
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className={styles.approval}>
              <Skeleton variant="circle" width={32} />
              <span className={styles.approvalBody}>
                <Skeleton width="50%" />
                <Skeleton width="80%" />
              </span>
            </li>
          ))}
        </ul>
      )}
      {!loading && items.length === 0 && (
        <EmptyState compact icon={CheckCircle2} title="All caught up" text="No leave or permission requests are waiting." />
      )}
      {!loading && items.length > 0 && (
        <ul className={styles.approvals}>
          {items.map((item) => (
            <li key={`${item.kind}-${item.id}`} className={styles.approval}>
              <Avatar name={item.employee_name || item.employee_code} size="md" />
              <span className={styles.approvalBody}>
                <span className={styles.approvalName}>
                  {item.employee_name || item.employee_code}{" "}
                  <span className={styles.muted}>· {item.employee_code}</span>
                </span>
                <span className={styles.approvalMeta}>{describe(item)}</span>
              </span>
              <StatusPill status={item.status} label={`With ${item.step}`} size="sm" />
            </li>
          ))}
        </ul>
      )}
      {!loading && pending?.permission > 0 && (
        <div style={{ marginTop: 12 }}>
          <Button variant="link" size="sm" to="/app/leave/permissions">Review permissions</Button>
        </div>
      )}
    </Card>
  );
};

export default PendingApprovalsCard;
