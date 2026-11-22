import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellOff } from "lucide-react";
import styles from "./NotificationBell.module.css";
import { notificationApiService, relativeTime } from "../../services/notificationApiService";

const POLL_MS = 60000;
const PAGE_SIZE = 20;

const NotificationBell = ({ iconClassName = "" }) => {
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshCount = useCallback(() => {
    if (document.hidden) return;
    notificationApiService.unreadCount().then(setCount).catch(() => {});
  }, []);

  const load = useCallback(async (beforeId) => {
    setLoading(true);
    setError("");
    try {
      const data = await notificationApiService.list({ limit: PAGE_SIZE, beforeId });
      setItems((prev) => (beforeId ? [...prev, ...data.items] : data.items));
      setHasMore(data.items.length === PAGE_SIZE);
      setCount(data.unread_count);
    } catch (err) {
      setError(err.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, POLL_MS);
    window.addEventListener("focus", refreshCount);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshCount);
    };
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return undefined;
    load();
    const onMouseDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, load]);

  const openItem = (item) => {
    if (!item.is_read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setCount((c) => Math.max(0, c - 1));
      notificationApiService.markRead(item.id).catch(refreshCount);
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const markAll = async () => {
    try {
      await notificationApiService.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setCount(0);
    } catch (err) {
      setError(err.message || "Could not mark notifications as read.");
    }
  };

  const badge = count > 99 ? "99+" : String(count);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.bellButton}
        onClick={() => setOpen((v) => !v)}
        aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
        aria-expanded={open}
        title="Notifications"
      >
        <Bell className={`${styles.bellIcon} ${iconClassName}`} aria-hidden="true" strokeWidth={1.9} />
        {count > 0 && <span className={styles.badge}>{badge}</span>}
      </button>

      {open && (
        <div className={styles.panel} role="dialog" aria-label="Notifications">
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>Notifications</span>
            <button type="button" className={styles.linkButton} onClick={markAll} disabled={count === 0}>
              Mark all as read
            </button>
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`${styles.item} ${item.is_read ? "" : styles.itemUnread}`}
                  onClick={() => openItem(item)}
                >
                  <span className={item.is_read ? styles.dotRead : styles.dot} aria-hidden="true" />
                  <span className={styles.itemBody}>
                    <span className={styles.itemTitle}>{item.title}</span>
                    {item.message && <span className={styles.itemMessage}>{item.message}</span>}
                    <span className={styles.itemTime}>{relativeTime(item.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!loading && !error && items.length === 0 && (
            <div className={styles.empty}>
              <BellOff className={styles.emptyIcon} aria-hidden="true" />
              <div>No notifications yet.</div>
              <div className={styles.emptyHint}>New requests and alerts will show up here.</div>
            </div>
          )}
          {loading && <div className={styles.loading}>Loading…</div>}
          {!loading && hasMore && (
            <button type="button" className={styles.moreButton} onClick={() => load(items[items.length - 1].id)}>
              Load older
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
