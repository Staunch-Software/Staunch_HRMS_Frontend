// Latest leave, permission and WFH requests of the signed-in employee (portal home).
import React from "react";
import { CalendarDays, Clock, House, Inbox } from "lucide-react";
import styles from "./PortalCards.module.css";
import Card from "../../ui/Card";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import Skeleton from "../../ui/Skeleton";
import { StatusBadge } from "./PortalLeaveShared";
import { describeLeaveRange, formatDate, formatDays, formatTime } from "../../services/leaveApiService";
import { describeWfhRange } from "../../services/wfhApiService";

const LIMIT = 5;

export const recentRequests = (leaves = [], permissions = [], wfh = []) =>
  [
    ...leaves.map((r) => ({ kind: "leave", row: r, at: r.created_at || r.from_date })),
    ...permissions.map((r) => ({ kind: "permission", row: r, at: r.created_at || r.date })),
    ...wfh.map((r) => ({ kind: "wfh", row: r, at: r.created_at || r.from_date })),
  ]
    .sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")))
    .slice(0, LIMIT);

const describe = ({ kind, row }) =>
  kind === "leave"
    ? { title: `${row.leave_type_name} · ${formatDays(row.days)} day(s)`, meta: describeLeaveRange(row) }
    : kind === "wfh"
    ? { title: `Work from home · ${formatDays(row.days)} day(s)`, meta: describeWfhRange(row) }
    : {
        title: `Permission · ${row.minutes} min`,
        meta: `${formatDate(row.date)}, ${formatTime(row.from_time)} - ${formatTime(row.to_time)}`,
      };

const RecentRequestsCard = ({ items, loading }) => (
  <Card
    title="Recent requests"
    subtitle="Your latest leave, permission and WFH requests"
    actions={<Button variant="link" size="sm" to="/portal/requests">View all</Button>}
  >
    {loading && (
      <ul className={styles.list}>
        {[0, 1, 2].map((i) => (
          <li key={i} className={styles.item}>
            <Skeleton variant="rect" width={36} height={36} radius={10} />
            <span className={styles.itemBody}>
              <Skeleton width="45%" />
              <Skeleton width="70%" />
            </span>
          </li>
        ))}
      </ul>
    )}
    {!loading && items.length === 0 && (
      <EmptyState compact icon={Inbox} title="No requests yet" text="Leave and permission requests you apply for show up here." />
    )}
    {!loading && items.length > 0 && (
      <ul className={styles.list}>
        {items.map((item) => {
          const { title, meta } = describe(item);
          const Icon = { leave: CalendarDays, wfh: House }[item.kind] || Clock;
          return (
            <li key={`${item.kind}-${item.row.id}`} className={styles.item}>
              <span className={styles.itemIcon}>
                <Icon aria-hidden="true" />
              </span>
              <span className={styles.itemBody}>
                <span className={styles.itemTitle}>{title}</span>
                <span className={styles.itemMeta}>{meta}</span>
              </span>
              <StatusBadge status={item.row.status} />
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);

export default RecentRequestsCard;
