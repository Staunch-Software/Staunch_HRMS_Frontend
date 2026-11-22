import React from "react";
import { BarChart3 } from "lucide-react";
import styles from "./Charts.module.css";
import EmptyState from "../EmptyState";
import Skeleton from "../Skeleton";
import { cx } from "../utils";

/** Legend list shared by Line and Bar charts. items: [{ label, color, kind: box|line|dashed }] */
export const ChartLegend = ({ items }) => (
  <ul className={styles.legend}>
    {items.map((item) => (
      <li key={item.label} className={styles.legendItem}>
        <span
          className={cx(styles.swatch, item.kind !== "box" && styles.swatchLine, item.kind === "dashed" && styles.swatchDashed)}
          style={{ background: item.color, color: item.color }}
          aria-hidden="true"
        />
        {item.label}
      </li>
    ))}
  </ul>
);

/** Loading / empty / legend wrapper around a chart canvas. */
const ChartFrame = ({ height, loading, empty, emptyText, legend, ariaLabel, className, children }) => {
  if (loading) {
    return <Skeleton variant="rect" height={height} radius={10} className={className} />;
  }
  if (empty) {
    return (
      <div className={className} style={{ minHeight: height, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <EmptyState compact icon={BarChart3} title="No data yet" text={emptyText} />
      </div>
    );
  }
  return (
    <div className={cx(styles.chart, className)}>
      {legend && legend.length > 1 && <ChartLegend items={legend} />}
      <div className={styles.canvasWrap} style={{ height }} role="img" aria-label={ariaLabel}>
        {children}
      </div>
    </div>
  );
};

export default ChartFrame;
