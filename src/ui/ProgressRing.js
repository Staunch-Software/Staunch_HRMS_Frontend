import React from "react";
import { cx } from "./utils";

const TONE_COLOR = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  info: "var(--info)",
  neutral: "var(--neutral)",
};

/**
 * Circular progress. value: 0-100 (clamped); size: px (default 48); thickness: px (default 5)
 * tone: primary | success | warning | danger | info | neutral; label: centre text
 * (defaults to the rounded percentage; pass null for none).
 */
const ProgressRing = ({ value = 0, size = 48, thickness = 5, tone = "primary", label, className, title }) => {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const text = label === undefined ? `${Math.round(pct)}%` : label;
  return (
    <span
      className={cx(className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={title}
      style={{ position: "relative", display: "inline-flex", width: size, height: size, flexShrink: 0 }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-hover)" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={TONE_COLOR[tone] || TONE_COLOR.primary}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.5s var(--ease)" }}
        />
      </svg>
      {text !== null && (
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: Math.max(10, Math.round(size * 0.24)),
            fontWeight: 600,
            color: "var(--text)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
};

export default ProgressRing;
