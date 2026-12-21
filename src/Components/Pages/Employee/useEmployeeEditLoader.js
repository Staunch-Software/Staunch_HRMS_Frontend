// Edit mode of the employee wizard: pre-fill the form from the existing employee
// (already in EmployeeContext's list, including all master-data fields) plus their
// bank account and pay profile (separate fetches). Logic moved unchanged from AddEmployeeFlow.
import { useEffect, useState } from "react";
import { employeeApiService } from "../../../services/employeeApiService";
import { payGroupApiService } from "../../../services/payGroupApiService";
import { payProfileToForm } from "./payProfileForm";
import { blankFormData, masterFieldsToForm, payProfileKey, todayIso } from "./employeeFormData";

const useEmployeeEditLoader = ({ isEditMode, editingEmployeeId, getEmployeeById, setFormData, setOriginalPayProfileKey,
  setOriginalPayProfile, setMaskedValues }) => {
  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isEditMode) return;
    const existing = getEmployeeById(editingEmployeeId);
    if (!existing) return; // EmployeeContext may still be loading its list
    setLoadError("");
    Promise.all([
      employeeApiService.getBankAccount(existing.id).catch(() => null), // no bank account on file yet - leave blank
      payGroupApiService.getEmployeePayProfile(existing.id),
    ])
      .then(([bankAccount, payProfile]) => {
        const payFields = payProfileToForm(payProfile);
        if (!payProfile) payFields.payEffectiveFrom = todayIso();
        setOriginalPayProfileKey(payProfileKey(payProfile ? payFields : blankFormData));
        setOriginalPayProfile(payProfile);
        setFormData({
          ...blankFormData,
          firstName: existing.firstName || "",
          lastName: existing.lastName || "",
          employeeId: existing.employeeId || "",
          dateOfJoining: existing.dateOfJoining || "",
          workEmail: existing.workEmail || "",
          mobileNumber: existing.mobileNumber || "",
          workLocation: existing.workLocation || "",
          designation: existing.designation || "",
          department: existing.department || "",
          basicSalary: existing.basicSalary ?? "",
          personalEmail: existing.personalEmail || "",
          gender: existing.gender || "",
          status: existing.status || "",
          ...masterFieldsToForm(existing),
          bankName: bankAccount?.bank_name || "",
          accountHolderName: bankAccount?.account_holder_name || "",
          accountNumber: bankAccount?.account_number || "",
          ifscCode: bankAccount?.ifsc_code || "",
          ...payFields,
        });
        setMaskedValues({
          aadhaarNumber: existing.aadhaarNumber || "",
          panNumber: existing.panNumber || "",
          accountNumber: bankAccount?.account_number || "",
        });
        setLoadingExisting(false);
      })
      .catch((err) => {
        setLoadError(err.message || "Failed to load employee for editing.");
        setLoadingExisting(false);
      });
    // Only re-run if the employee being edited changes, or once the context's
    // employee list first becomes available (existing flips from undefined to a record).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, editingEmployeeId, getEmployeeById(editingEmployeeId)]);

  return { loadingExisting, loadError };
};

export default useEmployeeEditLoader;
