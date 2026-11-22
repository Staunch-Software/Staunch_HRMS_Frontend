import React, { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import { PieChart } from "lucide-react";
import styles from "./Charts.module.css";
import EmptyState from "../EmptyState";
import Skeleton from "../Skeleton";
import { cx } from "../utils";
import { resolveColor, tooltipStyle } from "./chartSetup";

/**
 * Donut with a value legend (name, value, share) beside or below it.
 * labels; data: number[]; colors?: per-slice hex/palette names (default palette order;
 *   a slice labelled "Other"/"Others" is slate)
 * size: donut diameter px (default 180); centerValue / centerLabel: text in the hole
 * valueFormat(value) -> string; legend: right | bottom | false; loading; emptyText; ariaLabel
 * Keep it to 6 slices or fewer - fold the rest into "Others".
 */
const DonutChart = ({
  labels = [],
  data = [],
  colors,
  size = 180,
  centerValue,
  centerLabel,
  valueFormat = (v) => String(v),
  legend = "right",
  loading = false,
  emptyText,
  ariaLabel,
  className,
}) => {
  const palette = labels.map((label, i) => resolveColor(colors?.[i], i, label));
  const total = data.reduce((sum, v) => sum + (Number(v) || 0), 0);

  const chartData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          data,
          backgroundColor: palette,
          hoverBackgroundColor: palette,
          borderColor: "#FFFFFF",
          borderWidth: 2,
          hoverOffset: 4,
          borderRadius: 4,
        },
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [labels.join("|"), data.join("|"), palette.join("|")]
  );

  const options = useMemo(() => {
    const tooltip = tooltipStyle();
    tooltip.callbacks = {
      label: (ctx) => {
        const pct = total ? Math.round((ctx.parsed / total) * 100) : 0;
        return ` ${ctx.label}: ${valueFormat(ctx.parsed)} (${pct}%)`;
      },
    };
    return { responsive: true, maintainAspectRatio: false, cutout: "72%", plugins: { legend: { display: false }, tooltip } };
  }, [total, valueFormat]);

  if (loading) {
    return (
      <div className={cx(styles.donut, className)}>
        <Skeleton variant="circle" width={size} height={size} />
        {legend && <Skeleton lines={4} />}
      </div>
    );
  }
  if (!total) {
    return <EmptyState compact icon={PieChart} title="No data yet" text={emptyText} className={className} />;
  }

  return (
    <div className={cx(styles.donut, legend === "bottom" && styles.donutBottom, className)}>
      <div className={styles.donutCanvas} style={{ width: size, height: size }} role="img" aria-label={ariaLabel}>
        <Doughnut data={chartData} options={options} />
        {(centerValue !== undefined || centerLabel) && (
          <div className={styles.center}>
            {centerValue !== undefined && <span className={styles.centerValue}>{centerValue}</span>}
            {centerLabel && <span className={styles.centerLabel}>{centerLabel}</span>}
          </div>
        )}
      </div>
      {legend && (
        <ul className={styles.donutLegend}>
          {labels.map((label, i) => (
            <li key={label} className={styles.donutRow}>
              <span className={styles.swatch} style={{ background: palette[i] }} aria-hidden="true" />
              <span className={styles.donutName} title={label}>{label}</span>
              <span className={styles.donutValue}>{valueFormat(data[i])}</span>
              <span className={styles.donutPct}>{total ? Math.round((Number(data[i]) / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DonutChart;
