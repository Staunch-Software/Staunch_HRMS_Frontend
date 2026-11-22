// Salary component form state: per-type defaults, option lists, field rules, validation and payload.
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const defaultComponentBase = { id: null, name: "", code: "", status: true, description: "", payslipOrder: null };
const defaultEarning = {
  ...defaultComponentBase,
  componentType: "Earning",
  earningSubType: "",
  isTaxable: "",
  taxSection: "",
  calculationMethod: "",
  value: "",
  affectsPF: false,
  affectsESI: false,
  isProrated: true,
  isRecurring: true,
};
const defaultDeduction = {
  ...defaultComponentBase,
  componentType: "Deduction",
  deductionSubType: "",
  statutoryType: "",
  calculationMethod: "",
  value: "",
  roundingRule: "",
};
const defaultReimbursement = {
  ...defaultComponentBase,
  componentType: "Reimbursement",
  isTaxable: "",
  taxSection: "",
  proofRequired: true,
  claimLimitType: "",
  claimLimitAmount: null,
};
const DEFAULTS = { Earning: defaultEarning, Deduction: defaultDeduction, Reimbursement: defaultReimbursement };

// Fields sent to the API for a component type.
export const fieldKeysFor = (type) => Object.keys(DEFAULTS[type] || defaultComponentBase);

const toOptions = (arr) => arr.map((item) => ({ value: item, label: item }));
export const OPTIONS = {
  earningSubType: toOptions(["Fixed Pay", "Variable Pay", "Allowance", "Bonus"]),
  deductionSubType: toOptions(["Statutory", "Voluntary", "Loan Repayment", "Other"]),
  calculationMethod: toOptions(["Fixed Amount", "Percentage/Formula", "Based on Attendance/Input", "Slab Based"]),
  isTaxable: toOptions(["Yes", "No", "Partially Exempt", "Conditional"]),
  statutoryType: toOptions(["PF", "ESI", "PT", "TDS", "LWF", "Other"]),
  roundingRule: toOptions(["None", "Nearest Rupee", "Upper Rupee", "Lower Rupee"]),
  claimLimitType: toOptions(["None", "Per Claim", "Monthly", "Annually"]),
};

const asText = (v) => (v !== null && v !== undefined ? String(v) : "");

export const initComponentForm = (data, typeToAdd) => {
  const effectiveType = data?.componentType || typeToAdd || "Earning";
  const base = { ...(DEFAULTS[effectiveType] || defaultEarning) };
  if (data) {
    for (const key in base) {
      if (!has(data, key)) continue;
      if (typeof base[key] === "boolean") base[key] = data[key] === true;
      else if (data[key] !== null && data[key] !== undefined) base[key] = data[key];
    }
    base.value = asText(data.value);
    base.payslipOrder = asText(data.payslipOrder);
    base.claimLimitAmount = asText(data.claimLimitAmount);
  } else if (typeToAdd) {
    base.componentType = typeToAdd;
  }
  return base;
};

// Applies one field change plus the fields it resets.
export const applyFieldChange = (prev, name, value) => {
  const next = { ...prev, [name]: value };
  if (name === "deductionSubType" && value !== "Statutory") next.statutoryType = "";
  if (name === "isTaxable" && (value === "Yes" || value === "No")) next.taxSection = "";
  if (name === "claimLimitType" && value === "None") next.claimLimitAmount = "";
  if (name === "calculationMethod" && (value === "Based on Attendance/Input" || value === "Slab Based")) next.value = "";
  return next;
};

export const suggestCode = (name) =>
  name
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, "_")
    .substring(0, 15);

const validateValue = (d, errors) => {
  if (!d.calculationMethod) errors.calculationMethod = "Calculation Method is required.";
  if (d.calculationMethod === "Percentage/Formula" && !d.value?.trim()) {
    errors.value = "Formula is required for this calculation method.";
  }
  if (d.calculationMethod === "Fixed Amount" && d.value && isNaN(parseFloat(d.value))) {
    errors.value = "Default Amount must be a valid number.";
  }
};

export const validateComponent = (d, existingCodes) => {
  const errors = {};
  if (!d.name?.trim()) errors.name = "Component Name is required.";
  if (!d.code?.trim()) errors.code = "Component Code is required.";
  else if (
    existingCodes.filter((c) => c.id !== d.id).some((c) => c.code.toUpperCase() === d.code.toUpperCase())
  ) {
    errors.code = `Component Code '${d.code}' already exists.`;
  }

  if (d.componentType === "Earning") {
    if (!d.earningSubType) errors.earningSubType = "Earning Sub-Type is required.";
    if (!d.isTaxable) errors.isTaxable = "Taxability is required.";
    if (d.isTaxable === "Partially Exempt" && !d.taxSection?.trim()) {
      errors.taxSection = "Tax Exemption Section/Rule is required.";
    }
    validateValue(d, errors);
  } else if (d.componentType === "Deduction") {
    if (!d.deductionSubType) errors.deductionSubType = "Deduction Sub-Type is required.";
    if (d.deductionSubType === "Statutory" && !d.statutoryType) {
      errors.statutoryType = "Statutory Type is required for statutory deductions.";
    }
    validateValue(d, errors);
    if (!d.roundingRule) errors.roundingRule = "Rounding Rule is required.";
  } else {
    if (!d.isTaxable) errors.isTaxable = "Taxability is required.";
    if (d.isTaxable === "Conditional" && !d.taxSection?.trim()) {
      errors.taxSection = "Exemption Rule/Section is required for Conditional taxability.";
    }
    if (!d.claimLimitType) errors.claimLimitType = "Claim Limit Type is required.";
    const amount = parseFloat(d.claimLimitAmount);
    if (d.claimLimitType !== "None" && (d.claimLimitAmount === null || d.claimLimitAmount === "" || isNaN(amount) || amount < 0)) {
      errors.claimLimitAmount = "Valid positive Claim Limit Amount is required.";
    }
  }
  return errors;
};
