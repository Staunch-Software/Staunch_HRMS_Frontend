// Pay schedule form state: defaults, option lists, validation and the save payload.
export const defaultSchedule = {
  id: null,
  scheduleName: "",
  payFrequency: "Monthly",
  paymentDayRule: { type: "LastDayOfMonth" },
  holidayAdjustment: "Before",
  isActive: true,
  appliesTo: { departments: [], locations: [] },
  appliesToMode: "Specific",
  processingDayOffset: 2,
  firstEffectivePayDate: "",
  description: "",
};

// appliesToMode follows the saved data: "Specific" only when groups are selected.
export const initScheduleForm = (data) => {
  const baseData = data || defaultSchedule;
  const isSpecific =
    baseData.appliesTo !== null &&
    (baseData.appliesTo?.departments?.length > 0 || baseData.appliesTo?.locations?.length > 0);
  return {
    ...defaultSchedule,
    ...baseData,
    appliesToMode: isSpecific ? "Specific" : "All",
    appliesTo:
      baseData.appliesTo === null
        ? { departments: [], locations: [] }
        : {
            departments: baseData.appliesTo?.departments || [],
            locations: baseData.appliesTo?.locations || [],
          },
  };
};

const toOptions = (values) => values.map((value) => ({ value, label: value }));

export const FREQUENCY_OPTIONS = toOptions(["Monthly", "Semi-Monthly", "Bi-Weekly", "Weekly"]);
export const WEEKDAY_OPTIONS = toOptions(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Day ${i + 1}` }));
export const MONTHLY_DAY_OPTIONS = [{ value: "LastDayOfMonth", label: "Last day of month" }, ...DAY_OPTIONS];
export const HOLIDAY_OPTIONS = [
  { value: "Before", label: "Pay on day before" },
  { value: "After", label: "Pay on day after" },
];

export const paymentRuleFor = (frequency) => {
  switch (frequency) {
    case "Monthly":
      return { type: "LastDayOfMonth" };
    case "Semi-Monthly":
      return { type: "SpecificDays", dayOfMonth: 15, dayOfMonth2: null };
    case "Weekly":
      return { dayOfWeek: "Friday" };
    case "Bi-Weekly":
      return { dayOfWeek: "Friday", firstPayDate: "" };
    default:
      return {};
  }
};

// Returns the first problem as { field, message }, or null when the form can be saved.
export const validateSchedule = (formData) => {
  if (!formData.scheduleName.trim()) return { field: "scheduleName", message: "Schedule Name is required." };
  if (!formData.payFrequency) return { field: "payFrequency", message: "Pay Frequency is required." };
  if (formData.payFrequency === "Bi-Weekly" && !formData.paymentDayRule?.firstPayDate) {
    return { field: "firstPayDate", message: "First Pay Date is required for Bi-Weekly frequency." };
  }
  if (
    formData.payFrequency === "Semi-Monthly" &&
    (!formData.paymentDayRule?.dayOfMonth || !formData.paymentDayRule?.dayOfMonth2)
  ) {
    return {
      field: formData.paymentDayRule?.dayOfMonth ? "dayOfMonth2" : "dayOfMonth",
      message: "Both payment days are required for Semi-Monthly frequency.",
    };
  }
  if (
    formData.appliesToMode === "Specific" &&
    !formData.appliesTo?.departments?.length &&
    !formData.appliesTo?.locations?.length
  ) {
    return {
      field: "appliesTo",
      message: "Please select at least one Department or Location when applying to specific groups.",
    };
  }
  return null;
};

export const toSchedulePayload = (formData) => ({
  ...formData,
  processingDayOffset: parseInt(formData.processingDayOffset, 10) || 0,
  paymentDayRule: {
    ...formData.paymentDayRule,
    dayOfMonth: formData.paymentDayRule.dayOfMonth ? parseInt(formData.paymentDayRule.dayOfMonth, 10) : null,
    dayOfMonth2: formData.paymentDayRule.dayOfMonth2 ? parseInt(formData.paymentDayRule.dayOfMonth2, 10) : null,
  },
});
