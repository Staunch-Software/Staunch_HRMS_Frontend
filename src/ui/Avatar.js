import React from "react";
import { hashString } from "./utils";

// Soft background + strong text pairs, picked deterministically from the name.
const COLORS = [
  ["#dbeafe", "#1d4ed8"],
  ["#ccfbf1", "#0f766e"],
  ["#fef3c7", "#b45309"],
  ["#ede9fe", "#6d28d9"],
  ["#e0f2fe", "#0369a1"],
  ["#fce7f3", "#be185d"],
  ["#dcfce7", "#15803d"],
  ["#ffedd5", "#c2410c"],
];

const SIZES = { xs: 20, sm: 28, md: 32, lg: 40, xl: 48 };

export const initialsOf = (name = "") =>
  String(name)
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

/**
 * Round avatar with initials and a colour derived from the name.
 * name: full name; src: optional image URL; size: xs | sm | md | lg | xl or a number (px)
 */
const Avatar = ({ name = "", src, size = "md", className, title }) => {
  const px = typeof size === "number" ? size : SIZES[size] || SIZES.md;
  const [bg, fg] = COLORS[hashString(name) % COLORS.length];
  const style = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: px,
    height: px,
    borderRadius: "50%",
    background: bg,
    color: fg,
    fontSize: Math.max(9, Math.round(px * 0.38)),
    fontWeight: 600,
    letterSpacing: "0.02em",
    overflow: "hidden",
    userSelect: "none",
  };
  return (
    <span className={className} style={style} title={title ?? name} aria-label={name || undefined} role="img">
      {src ? (
        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
};

export default Avatar;
