// Form-state helpers for the Add/Edit Employee wizard (moved out of AddEmployeeFlow.js unchanged).
import { PAY_PROFILE_FIELDS, formToPayProfile, payProfileToForm } from "./payProfileForm";
import { payGroupApiService } from "../../../services/payGroupApiService";

// Employee master fields persisted by the backend (camelCase, same keys as
// the employee objects from employeeApiService).
export const MASTER_FIELDS = [
  "middleName", "dateOfBirth", "maritalStatus", "bloodGroup", "fatherSpouseName", "relation",
  "emergencyContactName", "emergencyContactNumber", "permanentAddress", "addressLine1", "addressLine2",
  "city", "state", "country", "postalCode", "aadhaarNumber", "panNumber", "employmentType",
  "pfApplicable", "uanNumber", "esiApplicable", "esiNumber", "insuranceApplicable", "geographicLocation",
  "client", "clientBranch", "remarks", "highestQualification", "certifications", "yearOfPassing",
  "university", "apprenticeshipType", "enrollmentId", "contractNo", "contractStartDate", "contractEndDate",
  "stipendAmount", "reportingManagerId", "noticeStartDate",
];
const BOOLEAN_FIELDS = ["pfApplicable", "esiApplicable", "insuranceApplicable"];

export const blankFormData = {
  firstName: "", lastName: "", employeeId: "", dateOfJoining: "",
  workEmail: "", mobileNumber: "", workLocation: "", designation: "",
  department: "",
  basicSalary: "", currency: "",
  ...Object.fromEntries(PAY_PROFILE_FIELDS.map((key) => [key, ""])),
  personalEmail: "", gender: "", differentlyAbled: "",
  bankName: "", accountHolderName: "", accountNumber: "", ifscCode: "", paymentMethod: "Bank Transfer",
  status: "",
  ...Object.fromEntries(MASTER_FIELDS.map((key) => [key, ""])),
};

// Form state for an existing employee's master fields: null -> '', booleans
// -> 'Yes'/'No' (what the selects use). If only the imported free-text
// permanent address exists, it pre-fills Address Line 1.
export const masterFieldsToForm = (employee) => {
  const result = {};
  MASTER_FIELDS.forEach((key) => {
    const value = employee[key];
    if (BOOLEAN_FIELDS.includes(key)) {
      result[key] = value === true ? "Yes" : value === false ? "No" : "";
    } else {
      result[key] = value === null || value === undefined ? "" : String(value);
    }
  });
  const hasStructuredAddress = ["addressLine1", "addressLine2", "city", "state", "postalCode"].some((key) => result[key]);
  if (!hasStructuredAddress && result.permanentAddress) {
    result.addressLine1 = result.permanentAddress;
  }
  return result;
};

export const todayIso = () => new Date().toISOString().slice(0, 10);

// Pay-profile form values compared to decide whether a new profile is needed.
export const payProfileKey = (data) =>
  JSON.stringify(PAY_PROFILE_FIELDS.map((k) => data[k] ?? ""));

const payProfileValuesKey = (data) =>
  JSON.stringify(PAY_PROFILE_FIELDS.filter((k) => k !== "payEffectiveFrom").map((k) => data[k] ?? ""));

export const payProfileChangeError = (data, originalKey, originalEffectiveFrom) =>
  originalEffectiveFrom && data.payGroupId && data.payEffectiveFrom === originalEffectiveFrom &&
  payProfileKey(data) !== originalKey
    ? "Choose a different effective date for the pay profile change to preserve the existing profile history."
    : "";

// Saves the pay profile when a group is chosen and something changed;
// returns an error message (the employee itself is already saved) or ''.
export const savePayProfile = async (employeeId, formData, originalKey, originalProfile = null) => {
  if (!formData.payGroupId || payProfileKey(formData) === originalKey) return "";
  try {
    if (originalProfile && payProfileValuesKey(formData) === payProfileValuesKey(payProfileToForm(originalProfile))) {
      await payGroupApiService.setEmployeePayProfile(employeeId, {
        ...originalProfile,
        effectiveFrom: formData.payEffectiveFrom,
      });
      return "";
    }
    const group = await payGroupApiService.getPayGroup(formData.payGroupId);
    await payGroupApiService.setEmployeePayProfile(employeeId, formToPayProfile(formData, group));
    return "";
  } catch (err) {
    return err.message || "unknown error";
  }
};

// Department and designation are optional (imported employees may have
// neither), but a name that is set must resolve. Returns { error } or the objects.
export const resolveOrgRefs = (formData, departments, designations) => {
  const departmentName = formData.department;
  const designationName = formData.designation;
  const departmentObject = departmentName ? departments.find((d) => d.name === departmentName) : null;
  if (departmentName && !departmentObject) {
    return { error: `Department "${departmentName}" not found. Please select a valid department.` };
  }
  const designationObject = designationName
    ? designations.find(
        (des) =>
          des.name === designationName &&
          (departmentObject ? des.departmentId === departmentObject.id : !des.departmentId)
      )
    : null;
  if (designationName && !designationObject) {
    const scope = departmentObject ? ` within department "${departmentName}"` : "";
    return { error: `Designation "${designationName}" not found${scope}. Please select a valid designation.` };
  }
  return { departmentObject, designationObject };
};
