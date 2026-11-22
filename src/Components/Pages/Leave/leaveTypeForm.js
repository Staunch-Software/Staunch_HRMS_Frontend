// Form constants for AddLeaveTypePage (moved unchanged out of the page).
export const TIERED = "MONTHLY_TIERED";

export const DEFAULT_TIERS = [
  { min_service_months: "0", days_per_month: "1", carry_forward: false, carry_forward_limit: "" },
  { min_service_months: "12", days_per_month: "2", carry_forward: true, carry_forward_limit: "" },
];

export const EMPTY = {
  code: "",
  name: "",
  description: "",
  annual_entitlement: "0",
  credit_mode: "YEARLY_UPFRONT",
  pro_rata_for_joiners: true,
  carry_forward: false,
  carry_forward_limit: "",
  is_paid: true,
  allow_half_day: true,
  sandwich_rule: true,
  allowed_during_notice: false,
  allow_negative_balance: false,
  service_tiers: DEFAULT_TIERS,
  joining_cutoff_day: "15",
  is_active: true,
  sort_order: "0",
};

export const FLAGS = [
  { key: "is_paid", label: "Paid leave", hint: "Unpaid leave (Loss of Pay) has no balance." },
  { key: "pro_rata_for_joiners", label: "Pro-rata for mid-year joiners", hint: "Yearly credit reduced by months not worked." },
  { key: "allow_half_day", label: "Half days allowed" },
  { key: "sandwich_rule", label: "Sandwich rule", hint: "Weekly offs and holidays between two leave days count as leave." },
  {
    key: "allowed_during_notice",
    label: "Allowed during notice period",
    hint: "If not, employees cannot apply for dates from their notice start date.",
  },
  { key: "allow_negative_balance", label: "Allow negative balance", hint: "Skip the balance check when applying and approving." },
  { key: "carry_forward", label: "Carry forward unused balance", hint: "Applied once at the yearly credit run." },
  { key: "is_active", label: "Active" },
];

// Flags that do not apply when the credit is monthly by length of service (the tiers decide).
export const TIERED_HIDDEN_FLAGS = ["pro_rata_for_joiners", "carry_forward"];

export const CREDIT_MODES = [
  { value: "YEARLY_UPFRONT", label: "Yearly, credited upfront" },
  { value: "MONTHLY_ACCRUAL", label: "Monthly accrual (1/12 each month)" },
  { value: TIERED, label: "Monthly by length of service" },
];

const text = (value) => (value === null || value === undefined ? "" : String(value));

const tierToForm = (t) => ({
  min_service_months: text(t.min_service_months),
  days_per_month: text(t.days_per_month),
  carry_forward: !!t.carry_forward,
  carry_forward_limit: text(t.carry_forward_limit),
});

export const toForm = (t) => ({
  ...EMPTY,
  ...t,
  description: t.description || "",
  annual_entitlement: String(t.annual_entitlement ?? "0"),
  carry_forward_limit: t.carry_forward_limit === null || t.carry_forward_limit === undefined ? "" : String(t.carry_forward_limit),
  service_tiers: t.service_tiers && t.service_tiers.length ? t.service_tiers.map(tierToForm) : DEFAULT_TIERS,
  joining_cutoff_day: String(t.joining_cutoff_day ?? 15),
  sort_order: String(t.sort_order ?? 0),
});

export const REQUIRED_ERROR = "Code and name are required.";
export const ENTITLEMENT_ERROR = "Annual entitlement must be 0 or more.";
export const TIERS_ERROR =
  "Each service tier needs a whole number of months (0 or more, all different) and days per month of 0 or more.";
export const CUTOFF_ERROR = "Joining cut-off day must be between 1 and 31.";

// Returns the API payload for the tiers, or null when a row is invalid.
export const tiersToPayload = (rows) => {
  const tiers = rows.map((row) => ({
    min_service_months: row.min_service_months === "" ? NaN : Number(row.min_service_months),
    days_per_month: row.days_per_month === "" ? NaN : Number(row.days_per_month),
    carry_forward: !!row.carry_forward,
    carry_forward_limit: row.carry_forward && row.carry_forward_limit !== "" ? Number(row.carry_forward_limit) : null,
  }));
  const months = tiers.map((t) => t.min_service_months);
  const valid =
    tiers.length > 0 &&
    new Set(months).size === months.length &&
    tiers.every(
      (t) =>
        Number.isInteger(t.min_service_months) && t.min_service_months >= 0 &&
        !Number.isNaN(t.days_per_month) && t.days_per_month >= 0 &&
        (t.carry_forward_limit === null || (!Number.isNaN(t.carry_forward_limit) && t.carry_forward_limit >= 0))
    );
  return valid ? tiers.sort((a, b) => a.min_service_months - b.min_service_months) : null;
};

const span = (months) => (months % 12 === 0 ? `${months / 12} yr` : `${months} mo`);

// "1/month (<1 yr, lapses) · 2/month (1 yr+, carries)"
export const tierSummary = (tiers = []) => {
  const sorted = [...tiers].sort((a, b) => Number(a.min_service_months) - Number(b.min_service_months));
  return sorted
    .map((t, i) => {
      const min = Number(t.min_service_months);
      const next = sorted[i + 1] ? Number(sorted[i + 1].min_service_months) : null;
      let who = `${span(min)}+`;
      if (min === 0) who = next !== null ? `<${span(next)}` : "all";
      else if (next !== null) who = `${span(min)} to <${span(next)}`;
      const limit = t.carry_forward && t.carry_forward_limit !== null && t.carry_forward_limit !== undefined;
      const rule = t.carry_forward ? `carries${limit ? `, max ${Number(t.carry_forward_limit)}` : ""}` : "lapses";
      return `${Number(t.days_per_month)}/month (${who}, ${rule})`;
    })
    .join(" · ");
};
