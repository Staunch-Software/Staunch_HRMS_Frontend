// Day-correction constants shared by the edit dialog, its fields and the attendance log.
export const STATUS_OPTIONS = [
  { value: "P", label: "Present" },
  { value: "A", label: "Absent" },
  { value: "HD", label: "Half day" },
  { value: "WO", label: "Week off" },
  { value: "H", label: "Holiday" },
  { value: "OD", label: "On duty" },
  { value: "LEAVE", label: "Leave" },
];

export const SOURCE_LABELS = { MANUAL: "Manual edit", UPLOAD_DAILY: "Daily upload", UPLOAD_MUSTER: "Muster upload" };

export const HALF_OPTIONS = [
  { value: "FULL", label: "Full day" },
  { value: "FIRST_HALF", label: "First half" },
  { value: "SECOND_HALF", label: "Second half" },
];

// "2026-10-29T09:01:00" -> "09:01" ("" when missing), for time inputs.
export const timeOfDay = (value) => {
  if (!value) return "";
  const match = /T(\d{2}):(\d{2})/.exec(value);
  return match ? `${match[1]}:${match[2]}` : "";
};
