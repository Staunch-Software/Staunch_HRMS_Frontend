// The activity history of one employee, opened from the employee edit page.
import React, { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { Alert, Button, Drawer, EmptyState, Skeleton } from "../../../ui";
import { auditLogApiService } from "../../../services/auditLogApiService";
import { ActivityChanges, CategoryBadge, formatWhen } from "../Settings/activity/activityShared";
import styles from "../Settings/activity/Activity.module.css";

const PAGE_SIZE = 20;

const EmployeeActivityDrawer = ({ employeeId, employeeName, open, onClose }) => {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    (nextPage) => {
      setLoading(true);
      return auditLogApiService
        .list({ employee_id: employeeId, page: nextPage, page_size: PAGE_SIZE })
        .then((result) => {
          setItems((prev) => (nextPage === 1 ? result.items : [...prev, ...result.items]));
          setTotal(result.total);
          setPage(nextPage);
          setError("");
        })
        .catch((err) => setError(err.message || "Could not load the activity."))
        .finally(() => setLoading(false));
    },
    [employeeId]
  );

  useEffect(() => {
    if (open && employeeId) load(1);
  }, [open, employeeId, load]);

  return (
    <Drawer open={open} onClose={onClose} title="Activity" subtitle={employeeName || undefined} size="lg">
      {error && <Alert tone="danger" action={<Button size="sm" onClick={() => load(1)}>Retry</Button>}>{error}</Alert>}
      {loading && items.length === 0 ? (
        <Skeleton lines={6} />
      ) : items.length === 0 && !error ? (
        <EmptyState icon={History} title="No activity yet" text="Changes to this employee and their requests will be listed here." compact />
      ) : (
        <>
          <ol className={styles.timeline}>
            {items.map((entry) => (
              <li key={entry.id} className={styles.timelineItem}>
                <div className={styles.timelineMeta}>
                  <CategoryBadge category={entry.category} />
                  <span>{formatWhen(entry.created_at)}</span>
                  <span>by {entry.actor_username || "system"}</span>
                </div>
                <p className={styles.timelineSummary}>{entry.summary}</p>
                {entry.details && <ActivityChanges details={entry.details} />}
              </li>
            ))}
          </ol>
          {items.length < total && (
            <div className={styles.loadMore}>
              <Button size="sm" loading={loading} onClick={() => load(page + 1)}>Show older</Button>
            </div>
          )}
        </>
      )}
    </Drawer>
  );
};

export default EmployeeActivityDrawer;
