import { formatCurrency, formatDate, humanize } from "../../../ui";

export const periodLabel = (start, end) => {
  if (!start && !end) return "-";
  const sameYear = String(start).slice(0, 4) === String(end).slice(0, 4);
  return `${formatDate(start, sameYear ? "short" : "medium")} – ${formatDate(end)}`;
};

export const runTypeLabel = (type) => (type ? humanize(type) : "-");

export const money = (value) => formatCurrency(value, { decimals: true });

export const AWAITING_APPROVAL = ["Calculated", "PendingApproval"];
