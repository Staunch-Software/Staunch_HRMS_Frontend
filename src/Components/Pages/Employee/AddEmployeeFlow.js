// Add / Edit Employee wizard (/app/employee/add, /app/employee/edit/:id).
import React, { useState } from "react";
import { History } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { useReferenceData } from "../../../Contexts/ReferenceDataContext";
import { employeeApiService } from "../../../services/employeeApiService";
import { Alert, Button, Card, Page, PageHeader, Skeleton, useToast } from "../../../ui";
import Stepper from "./Stepper";
import BasicDetailsForm from "./BasicDetails";
import SalaryDetailsForm from "./SalaryDetails";
import PersonalDetailsForm from "./PersonalDetails";
import StatutoryDetailsForm from "./StatutoryDetails";
import PaymentMethodForm from "./PaymentMethod";
import SalaryStructureAssignment from "./SalaryStructureAssignment";
import useEmployeeEditLoader from "./useEmployeeEditLoader";
import EmployeeActivityDrawer from "./EmployeeActivityDrawer";
import { blankFormData, payProfileChangeError, payProfileKey, resolveOrgRefs, savePayProfile, todayIso } from "./employeeFormData";

const steps = ["Basic Details", "Salary Details", "Personal Details", "Statutory & Other", "Payment Information"];
const SENSITIVE_API_KEYS = { aadhaarNumber: "aadhaar_number", panNumber: "pan_number", accountNumber: "account_number" };

const AddEmployeeFlow = () => {
  const { addEmployee, updateEmployee, getEmployeeById } = useEmployees();
  const { departments, designations } = useDepartments();
  const { locations, isLoading: refLoading, error: refError } = useReferenceData();
  const navigate = useNavigate();
  const toast = useToast();
  const { id: editingEmployeeId } = useParams();
  const isEditMode = !!editingEmployeeId;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [createdEmployee, setCreatedEmployee] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(blankFormData);
  // payProfileKey of the profile loaded in edit mode ('' -> none on file).
  const [originalPayProfileKey, setOriginalPayProfileKey] = useState(payProfileKey(blankFormData));
  const [originalPayProfile, setOriginalPayProfile] = useState(null);
  // Masked Aadhaar/PAN/account values as loaded in edit mode; see RevealButton.
  const [maskedValues, setMaskedValues] = useState({});
  const [activityOpen, setActivityOpen] = useState(false);
  const { loadingExisting, loadError } = useEmployeeEditLoader({
    isEditMode, editingEmployeeId, getEmployeeById, setFormData, setOriginalPayProfileKey,
    setOriginalPayProfile, setMaskedValues,
  });

  const updateFormData = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }));

  const revealSensitive = async (field) => {
    try {
      const sensitive = await employeeApiService.getSensitiveDetails(editingEmployeeId);
      updateFormData(field, sensitive[SENSITIVE_API_KEYS[field]] || "");
    } catch (err) {
      toast.error(`Could not reveal the value: ${err.message || "unknown error"}`);
    }
  };
  const masked = isEditMode ? { values: maskedValues, reveal: revealSensitive } : null;

  const handleNext = () => {
    if (currentStepIndex === 0 && !formData.payEffectiveFrom) {
      // New employees' pay profile starts on their joining date by default.
      updateFormData("payEffectiveFrom", isEditMode ? todayIso() : formData.dateOfJoining || todayIso());
    }
    setCurrentStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  };
  const handleBack = () => setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
  const handleCancel = () => navigate("/app/employee");

  const handleSubmitFlow = async () => {
    const profileChangeError = payProfileChangeError(formData, originalPayProfileKey, originalPayProfile?.effectiveFrom);
    if (profileChangeError) {
      toast.error(profileChangeError, "Cannot save pay profile");
      return;
    }
    const { error, departmentObject, designationObject } = resolveOrgRefs(formData, departments, designations);
    if (error) {
      toast.error(error, "Cannot save the employee");
      return;
    }
    const submissionData = {
      ...formData,
      departmentId: departmentObject ? departmentObject.id : null,
      departmentCode: departmentObject ? departmentObject.code : undefined,
      designationId: designationObject ? designationObject.id : null,
      designation: formData.designation,
      status: formData.status || "Active",
    };
    setSaving(true);
    try {
      if (isEditMode) {
        const updated = await updateEmployee(editingEmployeeId, submissionData);
        if (!updated) return; // updateEmployee already alerted on failure
        const profileError = await savePayProfile(updated.id || editingEmployeeId, formData, originalPayProfileKey,
          originalPayProfile);
        if (profileError) toast.warning(`Employee updated, but saving the pay profile failed: ${profileError}`);
        else toast.success("Employee updated successfully.");
        navigate("/app/employee");
        return;
      }
      const newEmployee = await addEmployee(submissionData);
      if (!newEmployee) return; // addEmployee already alerted (validation/duplicate/API error)
      const profileError = await savePayProfile(newEmployee.id, formData, originalPayProfileKey);
      if (profileError) toast.warning(`Employee added, but saving the pay profile failed: ${profileError}`);
      // Offer to assign salary components right away (BASIC is auto-created by the backend).
      setCreatedEmployee(newEmployee);
    } catch (err) {
      console.error("Error submitting employee data:", err);
      toast.error(`An unexpected error occurred: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const stepProps = { data: formData, updateData: updateFormData, onNext: handleNext, onBack: handleBack };
  const renderCurrentStep = () => {
    switch (currentStepIndex) {
      case 0:
        return (
          <BasicDetailsForm {...stepProps} onBack={undefined} onCancel={handleCancel} departments={departments || []}
            locations={locations || []} designations={designations || []} isLoadingReferenceData={refLoading}
            referenceDataError={refError} />
        );
      case 1:
        return <SalaryDetailsForm {...stepProps} onCancel={handleCancel} originalPayEffectiveFrom={originalPayProfile?.effectiveFrom} />;
      case 2:
        return <PersonalDetailsForm {...stepProps} onCancel={handleCancel} masked={masked} />;
      case 3:
        return <StatutoryDetailsForm {...stepProps} masked={masked} />;
      case 4:
        return <PaymentMethodForm {...stepProps} onNext={undefined} masked={masked} onSubmit={handleSubmitFlow}
          onCancel={handleCancel} saving={saving} isEditMode={isEditMode} />;
      default:
        return null;
    }
  };

  const crumbs = [{ label: "Employees", to: "/app/employee" }, { label: isEditMode ? "Edit employee" : "Add employee" }];
  const fullName = [formData.firstName, formData.lastName].filter(Boolean).join(" ");

  if (loadingExisting || loadError) {
    return (
      <Page>
        <PageHeader breadcrumbs={crumbs} />
        {loadError ? (
          <Alert tone="danger" title="This employee could not be loaded"
            action={<Button size="sm" to="/app/employee">Back to employees</Button>}>
            {loadError}
          </Alert>
        ) : (
          <>
            <Skeleton variant="rect" height={84} radius={14} />
            <Card><Skeleton lines={6} /></Card>
          </>
        )}
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        breadcrumbs={crumbs}
        subtitle={isEditMode
          ? `Editing ${fullName || "employee"} · ID ${formData.employeeId || "-"}`
          : "Fill in each step; salary components can be assigned right after saving."}
        actions={isEditMode ? <Button iconLeft={History} onClick={() => setActivityOpen(true)}>Activity</Button> : null}
      />
      <Stepper steps={steps} currentStepIndex={currentStepIndex} />
      {renderCurrentStep()}
      <SalaryStructureAssignment
        employee={createdEmployee}
        isOpen={!!createdEmployee}
        onClose={() => {
          setCreatedEmployee(null);
          navigate("/app/employee");
        }}
        introText="Employee added. Assign any additional salary components (HRA, PF, PT, etc.) now, or click Done to finish — you can always do this later from the Employee List."
      />
      {isEditMode && (
        <EmployeeActivityDrawer employeeId={editingEmployeeId} employeeName={fullName} open={activityOpen}
          onClose={() => setActivityOpen(false)} />
      )}
    </Page>
  );
};

export default AddEmployeeFlow;
