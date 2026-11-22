import React from "react";
import styles from "./Skeleton.module.css";
import { cx } from "./utils";

/**
 * Loading placeholder.
 * variant: text | rect | circle (default text); width/height: number (px) or CSS string
 * lines: for variant text, renders that many lines (the last one shorter)
 */
const Skeleton = ({ variant = "text", width, height, radius, lines = 1, className, style }) => {
  const size = (v) => (typeof v === "number" ? `${v}px` : v);
  const one = (key, w) => (
    <span
      key={key}
      aria-hidden="true"
      className={cx(styles.skeleton, variant === "text" && styles.text, variant === "circle" && styles.circle, className)}
      style={{
        width: size(w ?? (variant === "circle" ? height ?? 32 : "100%")),
        height: size(height ?? (variant === "circle" ? width ?? 32 : variant === "rect" ? 80 : undefined)),
        borderRadius: size(radius),
        ...style,
      }}
    />
  );
  if (variant === "text" && lines > 1) {
    return (
      <span className={styles.lines} role="status" aria-label="Loading">
        {Array.from({ length: lines }, (_, i) => one(i, i === lines - 1 ? "60%" : width))}
      </span>
    );
  }
  return one("one", width);
};

export default Skeleton;
