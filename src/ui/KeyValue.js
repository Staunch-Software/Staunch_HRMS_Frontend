import React from "react";
import styles from "./KeyValue.module.css";
import { cx } from "./utils";

/**
 * Label / value pairs (a <dl>).
 * items: [{ label, value, span? }] - value can be any node; empty values show "-"
 * layout: grid (labels above values, `columns` per row, default 2) | inline (label left, value right)
 */
const KeyValue = ({ items = [], columns = 2, layout = "grid", className }) => (
  <dl
    className={cx(styles.list, layout === "inline" && styles.inline, className)}
    style={layout === "grid" ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
  >
    {items
      .filter(Boolean)
      .map((item, i) => (
        <div
          key={`${item.label}-${i}`}
          className={styles.item}
          style={item.span ? { gridColumn: `span ${item.span}` } : undefined}
        >
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>
            {item.value === null || item.value === undefined || item.value === "" ? "-" : item.value}
          </dd>
        </div>
      ))}
  </dl>
);

export default KeyValue;
