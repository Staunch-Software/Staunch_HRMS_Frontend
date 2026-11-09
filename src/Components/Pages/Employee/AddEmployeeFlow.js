import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEmployees } from '../../../Contexts/EmployeeContext';
import { useDepartments } from '../../../Contexts/DepartmentContext';
import { useReferenceData } from '../../../Contexts/ReferenceDataContext';
import { employeeApiService } from '../../../services/employeeApiService';
import Stepper from './Stepper';
import BasicDetailsForm from './BasicDetails';
import SalaryDetailsForm, { PAY_PROFILE_FIELDS, payProfileToForm, formToPayProfile } from './SalaryDetails';
import { payGroupApiService } from '../../../services/payGroupApiService';
import PersonalDetailsForm from './PersonalDetails';
import StatutoryDetailsForm from './StatutoryDetails';
import PaymentMethodForm from './PaymentMethod';
import SalaryStructureAssignment from './SalaryStructureAssignment';
import styles from './AddEmployeeFlow.module.css';

const steps = ['Basic Details', 'Salary Details', 'Personal Details', 'Statutory & Other', 'Payment Information'];

// Employee master fields persisted by the backend (camelCase, same keys as
// the employee objects from employeeApiService).
const MASTER_FIELDS = [
    'middleName', 'dateOfBirth', 'maritalStatus', 'bloodGroup', 'fatherSpouseName', 'relation',
    'emergencyContactName', 'emergencyContactNumber', 'permanentAddress', 'addressLine1', 'addressLine2',
    'city', 'state', 'country', 'postalCode', 'aadhaarNumber', 'panNumber', 'employmentType',
    'pfApplicable', 'uanNumber', 'esiApplicable', 'esiNumber', 'insuranceApplicable', 'geographicLocation',
    'client', 'clientBranch', 'remarks', 'highestQualification', 'certifications', 'yearOfPassing',
    'university', 'apprenticeshipType', 'enrollmentId', 'contractNo', 'contractStartDate', 'contractEndDate',
    'stipendAmount',
];
const BOOLEAN_FIELDS = ['pfApplicable', 'esiApplicable', 'insuranceApplicable'];

const blankFormData = {
    firstName: '', lastName: '', employeeId: '', dateOfJoining: '',
    workEmail: '', mobileNumber: '', workLocation: '', designation: '',
    department: '',
    basicSalary: '', currency: '',
    ...Object.fromEntries(PAY_PROFILE_FIELDS.map((key) => [key, ''])),
    personalEmail: '', gender: '', differentlyAbled: '',
    bankName: '', accountHolderName: '', accountNumber: '', ifscCode: '', paymentMethod: 'Bank Transfer',
    status: '',
    ...Object.fromEntries(MASTER_FIELDS.map((key) => [key, ''])),
};

// Form state for an existing employee's master fields: null -> '', booleans
// -> 'Yes'/'No' (what the selects use). If only the imported free-text
// permanent address exists, it pre-fills Address Line 1.
const masterFieldsToForm = (employee) => {
    const result = {};
    MASTER_FIELDS.forEach((key) => {
        const value = employee[key];
        if (BOOLEAN_FIELDS.includes(key)) {
            result[key] = value === true ? 'Yes' : value === false ? 'No' : '';
        } else {
            result[key] = value === null || value === undefined ? '' : String(value);
        }
    });
    const hasStructuredAddress = ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode']
        .some((key) => result[key]);
    if (!hasStructuredAddress && result.permanentAddress) {
        result.addressLine1 = result.permanentAddress;
    }
    return result;
};

const todayIso = () => new Date().toISOString().slice(0, 10);

// Pay-profile form values compared to decide whether a new profile is needed.
const payProfileKey = (data) =>
    JSON.stringify(PAY_PROFILE_FIELDS.filter((k) => k !== 'payEffectiveFrom').map((k) => data[k] ?? ''));

// Saves the pay profile when a group is chosen and something changed;
// returns an error message (the employee itself is already saved) or ''.
const savePayProfile = async (employeeId, formData, originalKey) => {
    if (!formData.payGroupId || payProfileKey(formData) === originalKey) return '';
    try {
        const group = await payGroupApiService.getPayGroup(formData.payGroupId);
        await payGroupApiService.setEmployeePayProfile(employeeId, formToPayProfile(formData, group.calcModel));
        return '';
    } catch (err) {
        return err.message || 'unknown error';
    }
};

const AddEmployeeFlow = () => {
    const { addEmployee, updateEmployee, getEmployeeById } = useEmployees();
    const { departments, designations } = useDepartments();
    const { locations, isLoading: refLoading, error: refError } = useReferenceData();
    const navigate = useNavigate();
    const { id: editingEmployeeId } = useParams();
    const isEditMode = !!editingEmployeeId;
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [createdEmployee, setCreatedEmployee] = useState(null);
    const [loadingExisting, setLoadingExisting] = useState(isEditMode);
    const [loadError, setLoadError] = useState('');

    const [formData, setFormData] = useState(blankFormData);
    // payProfileKey of the profile loaded in edit mode ('' -> none on file).
    const [originalPayProfileKey, setOriginalPayProfileKey] = useState(payProfileKey(blankFormData));

    useEffect(() => {
        console.log("AddEmployeeFlow Mounted - Data:", { departments, designations, locations });
    }, [departments, designations, locations]);

    // Edit mode: pre-fill the wizard from the existing employee (already in
    // EmployeeContext's list, including all master-data fields) plus their
    // bank account (a separate fetch, since the list doesn't carry bank details).
    useEffect(() => {
        if (!isEditMode) return;
        const existing = getEmployeeById(editingEmployeeId);
        if (!existing) return; // EmployeeContext may still be loading its list
        setLoadError('');
        Promise.all([
            employeeApiService
                .getBankAccount(existing.id)
                .catch(() => null), // no bank account on file yet — fine, just leave those fields blank
            payGroupApiService.getEmployeePayProfile(existing.id),
        ])
            .then(([bankAccount, payProfile]) => {
                const payFields = { ...payProfileToForm(payProfile), payEffectiveFrom: todayIso() };
                setOriginalPayProfileKey(payProfileKey(payProfile ? payFields : blankFormData));
                setFormData({
                    ...blankFormData,
                    firstName: existing.firstName || '',
                    lastName: existing.lastName || '',
                    employeeId: existing.employeeId || '',
                    dateOfJoining: existing.dateOfJoining || '',
                    workEmail: existing.workEmail || '',
                    mobileNumber: existing.mobileNumber || '',
                    workLocation: existing.workLocation || '',
                    designation: existing.designation || '',
                    department: existing.department || '',
                    basicSalary: existing.basicSalary ?? '',
                    personalEmail: existing.personalEmail || '',
                    gender: existing.gender || '',
                    status: existing.status || '',
                    ...masterFieldsToForm(existing),
                    bankName: bankAccount?.bank_name || '',
                    accountHolderName: bankAccount?.account_holder_name || '',
                    accountNumber: bankAccount?.account_number || '',
                    ifscCode: bankAccount?.ifsc_code || '',
                    ...payFields,
                });
                setLoadingExisting(false);
            })
            .catch((err) => {
                setLoadError(err.message || 'Failed to load employee for editing.');
                setLoadingExisting(false);
            });
        // Only re-run if the employee being edited changes, or once the
        // context's employee list first becomes available (existing flips
        // from undefined to a real record).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditMode, editingEmployeeId, getEmployeeById(editingEmployeeId)]);

    const updateFormData = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleNext = () => {
        if (currentStepIndex === 0 && !formData.payEffectiveFrom) {
            // New employees' pay profile starts on their joining date by default.
            updateFormData('payEffectiveFrom', isEditMode ? todayIso() : formData.dateOfJoining || todayIso());
        }
        setCurrentStepIndex(prev => Math.min(prev + 1, steps.length - 1));
    };

    const handleBack = () => {
        setCurrentStepIndex(prev => Math.max(prev - 1, 0));
    };

    const handleCancel = () => {
        navigate('/app/employee');
    };

    const handleSubmitFlow = async () => {
        console.log("Attempting to submit final employee data:", formData);
        try {
             const selectedDepartmentName = formData.department;
             const selectedDesignationName = formData.designation;

             // Department and designation are optional (imported employees
             // may have neither), but a name that is set must resolve.
             const departmentObject = selectedDepartmentName
                 ? departments.find(d => d.name === selectedDepartmentName)
                 : null;
             if (selectedDepartmentName && !departmentObject) {
                 alert(`Error: Department "${selectedDepartmentName}" not found. Please select a valid department.`);
                 return;
             }

             const designationObject = selectedDesignationName
                 ? designations.find(des =>
                     des.name === selectedDesignationName &&
                     (departmentObject ? des.departmentId === departmentObject.id : !des.departmentId))
                 : null;
             if (selectedDesignationName && !designationObject) {
                 const scope = departmentObject ? ` within department "${selectedDepartmentName}"` : '';
                 alert(`Error: Designation "${selectedDesignationName}" not found${scope}. Please select a valid designation.`);
                 return;
             }

             const submissionData = {
                 ...formData,
                 departmentId: departmentObject ? departmentObject.id : null,
                 departmentCode: departmentObject ? departmentObject.code : undefined,
                 designationId: designationObject ? designationObject.id : null,
                 designation: selectedDesignationName,
                 status: formData.status || 'Active',
             };

             if (isEditMode) {
                 console.log("Data being sent to updateEmployee context function:", submissionData);
                 const updated = await updateEmployee(editingEmployeeId, submissionData);
                 if (!updated) return; // updateEmployee already alerted on failure
                 const profileError = await savePayProfile(updated.id || editingEmployeeId, formData, originalPayProfileKey);
                 alert(profileError
                     ? `Employee updated, but saving the pay profile failed: ${profileError}`
                     : 'Employee updated successfully!');
                 navigate('/app/employee');
                 return;
             }

             console.log("Data being sent to addEmployee context function:", submissionData);
             const newEmployee = await addEmployee(submissionData); // Pass the prepared data
             if (!newEmployee) return; // addEmployee already alerted (validation/duplicate/API error)
             const profileError = await savePayProfile(newEmployee.id, formData, originalPayProfileKey);
             if (profileError) alert(`Employee added, but saving the pay profile failed: ${profileError}`);

             // Instead of navigating away immediately, offer to assign salary
             // components (BASIC is already auto-created from basicSalary by
             // the backend) right here, so payroll setup happens in one flow
             // instead of a separate trip to the Employee List afterward.
             setCreatedEmployee(newEmployee);

        } catch (error) {
            console.error("Error submitting employee data:", error);
            alert(`An unexpected error occurred: ${error.message}`); // Show error to user
        }
    };

    const handleFinishAfterSalaryStep = () => {
        setCreatedEmployee(null);
        navigate('/app/employee');
    };

    const renderCurrentStep = () => {
        switch (currentStepIndex) {
            case 0:
                return <BasicDetailsForm
                           data={formData}
                           updateData={updateFormData}
                           onNext={handleNext}
                           onCancel={handleCancel}
                           departments={departments || []}
                           locations={locations || []}
                           designations={designations || []}
                           isLoadingReferenceData={refLoading}
                           referenceDataError={refError}
                       />;
            case 1:
                return <SalaryDetailsForm
                           data={formData}
                           updateData={updateFormData}
                           onNext={handleNext}
                           onBack={handleBack}
                           onCancel={handleCancel}
                       />;
            case 2:
                return <PersonalDetailsForm
                           data={formData}
                           updateData={updateFormData}
                           onNext={handleNext}
                           onBack={handleBack}
                           onCancel={handleCancel}
                        />;
            case 3:
                return <StatutoryDetailsForm
                           data={formData}
                           updateData={updateFormData}
                           onNext={handleNext}
                           onBack={handleBack}
                       />;
            case 4:
                return <PaymentMethodForm
                           data={formData}
                           updateData={updateFormData}
                           onSubmit={handleSubmitFlow} // Final submit happens here
                           onBack={handleBack}
                           onCancel={handleCancel}
                       />;
            default:
                 setCurrentStepIndex(0);
                 return <div>Error: Invalid Step</div>;
        }
    };

    if (loadingExisting) {
        return <div className={styles.flowContainer}><p style={{ padding: 24 }}>Loading employee...</p></div>;
    }
    if (loadError) {
        return <div className={styles.flowContainer}><p style={{ padding: 24, color: '#dc3545' }}>{loadError}</p></div>;
    }

    return (
        <div className={styles.flowContainer}>
            <Stepper steps={steps} currentStepIndex={currentStepIndex} />
            {isEditMode && (
                <p style={{ padding: '0 24px', color: '#495057' }}>
                    Editing {formData.firstName} {formData.lastName} (ID: {formData.employeeId})
                </p>
            )}
            <div className={styles.stepContent}>
                {renderCurrentStep()}
            </div>
            <SalaryStructureAssignment
                employee={createdEmployee}
                isOpen={!!createdEmployee}
                onClose={handleFinishAfterSalaryStep}
                introText="Employee added. Assign any additional salary components (HRA, PF, PT, etc.) now, or click Done to finish — you can always do this later from the Employee List."
            />
        </div>
    );
};

export default AddEmployeeFlow;