import React from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import styles from "./StatCard.module.css";
import ProgressRing from "./ProgressRing";
import Skeleton from "./Skeleton";
import { cx, renderIcon } from "./utils";

const trendParts = (trend, invert) => {
  if (trend === null || trend === undefined || trend === "") return null;
  const value = typeof trend === "object" ? trend.value : trend;
  const label = typeof trend === "object" ? trend.label : null;
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  const direction = n > 0 ? "up" : n < 0 ? "down" : "flat";
  const good = invert ? direction === "down" : direction === "up";
  const tone = direction === "flat" ? "flat" : good ? "up" : "down";
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  const text = `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}%`;
  return { tone, Icon, text, label };
};

/**
 * KPI tile: icon + label, big value, footnote with a coloured left rule.
 * tone: primary | success | warning | danger | info | neutral - colours the icon and the rule
 * trend: number (e.g. 4.2 or -1.5, shown as +4.2% / -1.5%) or { value, label }
 * invertTrend: true when "up" is bad (e.g. late arrivals)
 * progress: 0-100 shows a ProgressRing next to the value
 * to / onClick: makes the whole tile a link / button; loading: skeleton state
 */
const StatCard = ({
  icon,
  label,
  value,
  footnote,
  tone = "primary",
  trend,
  invertTrend = false,
  progress,
  progressLabel,
  loading = false,
  to,
  onClick,
  className,
}) => {
  const t = trendParts(trend, invertTrend);
  const body = (
    <>
      <div className={styles.top}>
        {icon && <span className={styles.iconWrap}>{renderIcon(icon, { className: styles.icon })}</span>}
        <span className={styles.label}>{label}</span>
      </div>
      <div className={styles.middle}>
        {loading ? (
          <Skeleton variant="rect" width="55%" height={30} />
        ) : (
          <span className={styles.value}>{value ?? "-"}</span>
        )}
        {!loading && progress !== undefined && progress !== null && (
          <ProgressRing value={progress} size={44} thickness={5} tone={tone} label={progressLabel} />
        )}
      </div>
      <div className={styles.foot}>
        {loading ? (
          <Skeleton width="70%" />
        ) : (
          <>
            {t && (
              <span className={cx(styles.trend, styles[t.tone])}>
                <t.Icon className={styles.trendIcon} aria-hidden="true" />
                {t.text}
              </span>
            )}
            {t?.label && <span>{t.label}</span>}
            {footnote && <span>{footnote}</span>}
          </>
        )}
      </div>
    </>
  );
  const classes = cx(styles.card, styles[tone], (to || onClick) && styles.clickable, className);
  if (to) {
    return (
      <Link to={to} data-stat-card="" className={classes}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" data-stat-card="" className={classes} onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div data-stat-card="" className={classes}>{body}</div>;
};

export default StatCard;
