import React from "react";
import { History } from "lucide-react";
import styles from "./Resignation.module.css";
import { EmptyState } from "../../ui";
import { eventLabel, formatDateTime } from "../../services/resignationApiService";

const ResignationEvents = ({ events = [] }) => {
  if (!events.length) return <EmptyState compact icon={History} title="No history yet" />;
  return (
    <ol className={styles.events} aria-label="Request history">
      {events.map((e) => (
        <li key={e.id} className={styles.event}>
          <div className={styles.eventTitle}>{eventLabel(e.event)}</div>
          <div className={styles.muted}>
            {[e.actor_name, formatDateTime(e.created_at)].filter(Boolean).join(" · ")}
          </div>
          {e.remarks && <div className={styles.text}>&ldquo;{e.remarks}&rdquo;</div>}
        </li>
      ))}
    </ol>
  );
};

export default ResignationEvents;
