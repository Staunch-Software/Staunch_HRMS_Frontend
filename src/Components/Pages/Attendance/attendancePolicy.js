// Attendance policy form helpers shared by the default policy and location overrides.
export const DAYS = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
  ["sat", "Sat"],
  ["sun", "Sun"],
];
export const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
  "October", "November", "December"];
const NUMBER_FIELDS = [
  "required_minutes", "free_lates_per_month", "late_deduction_days", "permission_monthly_minutes",
  "permission_max_per_month", "permission_max_minutes_each", "permission_half_day_above_minutes",
  "permission_full_day_above_minutes", "min_notice_days", "leave_year_start_month", "late_block_size",
  "wfh_min_notice_days", "late_upload_hold_days", "regularization_max_back_days", "regularization_monthly_cap",
];

export const hhmm = (value) => (value ? String(value).slice(0, 5) : "");

export const toForm = (policy) => ({
  ...policy,
  shift_start: hhmm(policy.shift_start),
  grace_until: hhmm(policy.grace_until),
  weekday_pattern: { ...policy.weekday_pattern },
  saturdays_off: [...(policy.saturdays_off || [])],
  saturday_off_mode: policy.saturday_off_mode || "HR_MONTHLY",
  late_block_size: policy.late_block_size ?? 3,
  wfh_min_notice_days: policy.wfh_min_notice_days ?? 1,
  late_upload_hold_days: policy.late_upload_hold_days ?? 2,
  regularization_max_back_days: policy.regularization_max_back_days ?? 7,
  regularization_monthly_cap: policy.regularization_monthly_cap ?? 3,
});

const dayText = (value) => {
  const whole = Math.floor(value);
  const half = value - whole >= 0.5;
  if (!half) return `${whole} day${whole === 1 ? "" : "s"}`;
  return `${whole || ""}½ day${whole ? "s" : ""}`;
};

// "after the 2 free lates, every block of 3 lates costs 0.5 day LOP: 3–5 lates = ½ day, 6–8 = 1 day."
export const lateBlockExample = (form) => {
  const free = Math.max(0, Number(form.free_lates_per_month) || 0);
  const block = Math.max(1, Number(form.late_block_size) || 1);
  const deduction = Number(form.late_deduction_days) || 0;
  const range = (n) => {
    const from = free + (n - 1) * block + 1;
    const to = free + n * block;
    return from === to ? `${from} lates` : `${from}–${to} lates`;
  };
  return `after the ${free} free late${free === 1 ? "" : "s"}, every started block of ${block} late${block === 1 ? "" : "s"} costs ${deduction} day LOP: ${range(1)} = ${dayText(deduction)}, ${range(2)} = ${dayText(deduction * 2)}.`;
};

export const toPayload = (form) => {
  const payload = {
    shift_start: form.shift_start,
    grace_until: form.grace_until,
    weekday_pattern: form.weekday_pattern,
    saturdays_off: form.saturdays_off,
    saturday_off_mode: form.saturday_off_mode,
    missing_out_policy: form.missing_out_policy,
    effective_from: form.effective_from,
  };
  NUMBER_FIELDS.forEach((key) => {
    payload[key] = Number(form[key]);
  });
  return payload;
};

// "Sun; Saturday chosen by HR each month" style summary of an override's off days.
export const offDaysSummary = (o) => {
  let text = DAYS.filter(([k]) => o.weekday_pattern[k] === "OFF").map(([, l]) => l).join(", ") || "None";
  if (o.weekday_pattern.sat !== "OFF" && (o.saturday_off_mode || "HR_MONTHLY") === "HR_MONTHLY") {
    text += "; Saturday chosen by HR each month";
  }
  if (o.weekday_pattern.sat !== "OFF" && o.saturday_off_mode === "FIXED_NTH" && o.saturdays_off.length > 0) {
    text += `; ${o.saturdays_off.map((n) => ORDINALS[n - 1]).join(", ")} Saturday`;
  }
  return text;
};

export const yearOptions = (from, to) => {
  const out = [];
  for (let y = from; y <= to; y += 1) out.push({ value: y, label: String(y) });
  return out;
};

export const locationOptions = (locations, suffix = "") =>
  locations.map((l) => ({ value: String(l.id), label: `${l.name}${suffix}` }));
