import { formatDate, formatTime } from "../ui";

// The control database stores UTC; SQLite drops the offset, so a bare
// timestamp is read as UTC rather than browser-local time.
const asUtc = (value) => (typeof value === "string" && /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value) ? `${value}Z` : value);

export const when = (value) => {
  if (!value) return "-";
  const date = new Date(asUtc(value));
  return `${formatDate(date)} ${formatTime(date)}`;
};

export const bytes = (value) => {
  if (value === null || value === undefined) return "-";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
};

export const shortRevision = (revision) => (revision ? revision.slice(0, 12) : "-");
