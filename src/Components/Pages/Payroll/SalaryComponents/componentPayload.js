// Turns the salary component form state into the object the API service saves.
import { fieldKeysFor } from "./componentForm";

const toComponentPayload = (formData) => {
  const data = { ...formData };
  data.payslipOrder = data.payslipOrder ? parseInt(data.payslipOrder, 10) : null;

  if ((data.componentType === "Earning" || data.componentType === "Deduction") && data.calculationMethod === "Fixed Amount") {
    const numVal = parseFloat(data.value);
    data.value = isNaN(numVal) ? null : numVal;
  }
  if (data.componentType === "Reimbursement") {
    const limitAmount = parseFloat(data.claimLimitAmount);
    data.claimLimitAmount = data.claimLimitType !== "None" && !isNaN(limitAmount) ? limitAmount : null;
  }

  const type = data.componentType;
  if (type === "Deduction" && data.deductionSubType !== "Statutory") data.statutoryType = null;
  if (type === "Reimbursement" && data.claimLimitType === "None") data.claimLimitAmount = null;

  const payload = {};
  fieldKeysFor(type).forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(data, key)) payload[key] = data[key];
  });

  payload.status = payload.status === true;
  if (type === "Earning") {
    payload.affectsPF = payload.affectsPF === true;
    payload.affectsESI = payload.affectsESI === true;
    payload.isProrated = payload.isProrated === true;
    payload.isRecurring = payload.isRecurring === true;
  }
  if (type === "Reimbursement") payload.proofRequired = payload.proofRequired === true;
  return payload;
};

export default toComponentPayload;
