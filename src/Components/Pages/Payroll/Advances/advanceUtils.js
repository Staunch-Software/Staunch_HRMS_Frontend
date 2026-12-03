import { formatDate } from "../../../../ui";

export const formatMonth = (month) => (month ? formatDate(`${month}-01`, "month") : "-");

export const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const INSTALLMENT_MODES = [
  { value: "amount", label: "Monthly installment" },
  { value: "count", label: "Number of installments" },
];

export const toNumber = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

export const installmentHint = (amount, mode, value) => {
  const total = toNumber(amount);
  const v = toNumber(value);
  if (!total || !v || v <= 0) return "";
  if (mode === "count") return `About ${Math.ceil((total / v) * 100) / 100} a month for ${Math.round(v)} months.`;
  return `Recovered over about ${Math.ceil(total / v)} months.`;
};

export const installmentBody = (mode, value) =>
  mode === "count"
    ? { installments: toNumber(value) === null ? null : Math.round(toNumber(value)), installment_amount: null }
    : { installment_amount: toNumber(value), installments: null };

export const ADVANCE_HELP =
  "Recovery is deducted automatically as \"Salary advance recovery\" in pay-group payroll runs from the start month. It stays provisional until the run is approved.";
