// Leave balance cards per leave type (portal home and Leave Balance page).
import React from "react";
import styles from "./PortalCards.module.css";
import ProgressRing from "../../ui/ProgressRing";
import KeyValue from "../../ui/KeyValue";
import Skeleton from "../../ui/Skeleton";
import { formatDays } from "../../services/leaveApiService";

const TONES = ["primary", "success", "info", "warning", "neutral"];

const entitlement = (b) => Number(b.carried_forward || 0) + Number(b.credited || 0) + Number(b.adjusted || 0);

const monthName = (ref) => {
  if (!ref) return "This month";
  const [y, m] = ref.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
};

const breakdown = (b) =>
  [
    { label: "Carried forward", value: formatDays(b.carried_forward) },
    { label: "Credited", value: formatDays(b.credited) },
    Number(b.adjusted) !== 0 && { label: "Adjusted by HR", value: formatDays(b.adjusted) },
    { label: "Used", value: formatDays(b.used) },
    Number(b.late_deducted) > 0 && { label: "Late-mark deductions", value: formatDays(b.late_deducted) },
    { label: "Pending approval", value: formatDays(b.pending) },
    b.month && { label: `Credited ${monthName(b.month)}`, value: formatDays(b.month_credited) },
    b.month && { label: `Balance ${monthName(b.month)}`, value: formatDays(b.month_available) },
  ].filter(Boolean);

export const BalanceCard = ({ b, index = 0, detailed = false }) => {
  const total = entitlement(b);
  const percent = total > 0 ? Math.max(0, Math.min(100, (Number(b.available) / total) * 100)) : null;
  return (
    <div className={styles.balanceCard}>
      <div className={styles.balanceTop}>
        <span className={styles.balanceName}>{b.leave_type_name}</span>
        {percent !== null && (
          <ProgressRing value={percent} size={40} thickness={4} tone={TONES[index % TONES.length]} label={null}
            title={`${Math.round(percent)}% available`} />
        )}
      </div>
      <div className={styles.balanceValue}>
        {formatDays(b.available)}
        <span className={styles.balanceUnit}>days available</span>
      </div>
      <div className={styles.balanceFoot}>
        Used {formatDays(b.used)}
        {Number(b.pending) > 0 ? ` · ${formatDays(b.pending)} pending` : ""}
        {total > 0 ? ` · of ${formatDays(total)}` : ""}
      </div>
      {b.month && (
        <div className={styles.balanceFoot}>
          {monthName(b.month)}: {formatDays(b.month_credited)} credited · {formatDays(b.month_available)} left
        </div>
      )}
      {detailed && (
        <div className={styles.breakdown}>
          <KeyValue layout="inline" items={breakdown(b)} />
        </div>
      )}
    </div>
  );
};

const BalanceCards = ({ balances, loading, detailed = false }) => {
  if (loading) {
    return (
      <div className={styles.balances}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="rect" height={detailed ? 240 : 132} radius={14} />
        ))}
      </div>
    );
  }
  return (
    <div className={styles.balances}>
      {balances.map((b, i) => (
        <BalanceCard key={b.leave_type_id} b={b} index={i} detailed={detailed} />
      ))}
    </div>
  );
};

export default BalanceCards;
