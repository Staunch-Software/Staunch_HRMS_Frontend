// Display formatters shared by pages and charts (Indian locale).

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = new Intl.NumberFormat("en-IN");

const isBlank = (value) => value === null || value === undefined || value === "" || Number.isNaN(Number(value));

// formatCurrency(125000) -> "₹1,25,000"; { decimals: true } keeps paise;
// { compact: true } -> "₹1.25 L" / "₹2.4 Cr" / "₹12.5 K".
export const formatCurrency = (value, { compact = false, decimals = false, fallback = "-" } = {}) => {
  if (isBlank(value)) return fallback;
  const n = Number(value);
  if (compact) {
    const abs = Math.abs(n);
    const sign = n < 0 ? "-" : "";
    if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)} Cr`;
    if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)} L`;
    if (abs >= 1e3) return `${sign}₹${trim(abs / 1e3)} K`;
    return inr.format(n);
  }
  return (decimals ? inr2 : inr).format(n);
};

const trim = (n) => (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, "");

export const formatNumber = (value, fallback = "-") => (isBlank(value) ? fallback : num.format(Number(value)));

export const formatPercent = (value, { digits = 1, fallback = "-" } = {}) =>
  isBlank(value) ? fallback : `${Number(value).toFixed(digits).replace(/\.0+$/, "")}%`;

const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  // Plain YYYY-MM-DD is a local calendar date, not UTC midnight.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
};

const DATE_STYLES = {
  short: { day: "2-digit", month: "short" },
  medium: { day: "2-digit", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  weekday: { weekday: "short", day: "2-digit", month: "short", year: "numeric" },
  month: { month: "short", year: "numeric" },
};

// formatDate("2026-11-16") -> "16 Nov 2026"; styles: short | medium | long | weekday | month.
export const formatDate = (value, style = "medium", fallback = "-") => {
  const d = toDate(value);
  if (!d || Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString("en-GB", DATE_STYLES[style] || DATE_STYLES.medium);
};

export const formatTime = (value, fallback = "-") => {
  const d = toDate(value);
  if (!d || Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
};

// "PENDING_HR" -> "Pending HR", "PendingApproval" -> "Pending Approval".
export const humanize = (text = "") =>
  String(text)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/\b(hr|lop|od|tds|pf|esi|pt|id)\b/g, (w) => w.toUpperCase())
    .replace(/^\w/, (c) => c.toUpperCase());
