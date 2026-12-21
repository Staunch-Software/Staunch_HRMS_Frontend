// Salary step of the Add/Edit Employee wizard. With a pay group chosen it
// collects the employee's pay profile: only the fields that group's formulas
// read plus its custom employee fields. Without one it keeps the legacy Basic
// Salary that feeds the component-formula engine. When editing an existing
// employee it also shows their Tax (TDS) section.
import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert, Badge, DateInput, FormField, NumberInput, Select } from "../../../ui";
import { FullRow } from "../../Shared/FormLayout";
import { ATTENDANCE_SOURCE_LABELS, payGroupApiService } from "../../../services/payGroupApiService";
import { StepFooter, StepSection, WizardStep } from "./WizardStep";
import { CustomProfileFields, StandardProfileFields } from "./PayProfileFields";
import PayProfilePreview from "./PayProfilePreview";
import TaxDeclarationSection from "./TaxDeclarationSection";
import { requiredProfileKeys, validatePayProfile } from "./salaryValidation";
import styles from "./SalaryDetails.module.css";

export { PAY_PROFILE_FIELDS, payProfileToForm, formToPayProfile, skillKey } from "./payProfileForm";

const SalaryDetailsForm = ({ data, updateData, onNext, onBack, onCancel, originalPayEffectiveFrom }) => {
  const { id: editingEmployeeId } = useParams();
  const [errors, setErrors] = useState({});
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState("");

  useEffect(() => {
    payGroupApiService
      .listPayGroups()
      .then(setGroups)
      .catch((err) => setGroupsError(err.message || "Could not load pay groups."))
      .finally(() => setGroupsLoading(false));
  }, []);

  const group = useMemo(() => groups.find((g) => String(g.id) === String(data.payGroupId)) || null, [groups, data.payGroupId]);
  const groupOptions = [
    { value: "", label: "None (Basic salary and salary components)" },
    ...groups
      .filter((g) => g.isActive || String(g.id) === String(data.payGroupId))
      .map((g) => ({ value: String(g.id), label: `${g.name} (${g.code})${g.isActive ? "" : " - inactive"}` })),
  ];

  const change = (name, value) => {
    updateData(name, value);
    setErrors((prev) => (name === "payExtra" ? Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("extra."))) : { ...prev, [name]: undefined }));
  };

  const handleNext = () => {
    const found = validatePayProfile(data, group);
    setErrors(found);
    if (Object.keys(found).length === 0) onNext();
  };

  const hasProfileFields = group && (group.profileFields.length > 0 || group.employeeFields.length > 0);

  return (
    <WizardStep onSubmit={handleNext} footer={<StepFooter onBack={onBack} onCancel={onCancel} submit />}>
      <StepSection title="Pay group" subtitle="Decides how this employee's pay is calculated each month.">
        {groupsError && (
          <FullRow>
            <Alert tone="danger">{groupsError}</Alert>
          </FullRow>
        )}
        <FormField label="Pay group">
          <Select
            options={groupOptions} value={String(data.payGroupId ?? "")} isLoading={groupsLoading}
            onChange={(v) => change("payGroupId", v || "")} placeholder="Select pay group"
          />
        </FormField>
        {group ? (
          <FormField label="Effective from" required error={errors.payEffectiveFrom}
            help={originalPayEffectiveFrom
              ? `The saved profile starts on ${originalPayEffectiveFrom}. Choose a different date when changing its values.`
              : "The pay profile applies from this date."}>
            <DateInput value={data.payEffectiveFrom ?? ""} onChange={(e) => change("payEffectiveFrom", e.target.value)} />
          </FormField>
        ) : (
          <FormField label="Basic salary" optional error={errors.basicSalary} help="Monthly. Other components can be assigned after saving.">
            <NumberInput prefix="₹" min={0} value={data.basicSalary ?? ""} onChange={(e) => change("basicSalary", e.target.value)} />
          </FormField>
        )}
        {group && (
          <FullRow>
            <div className={styles.groupMeta}>
              {group.description && <span>{group.description}</span>}
              <Badge size="sm" tone="neutral">{group.linesCount} pay lines</Badge>
              <Badge size="sm" tone="neutral">Attendance: {ATTENDANCE_SOURCE_LABELS[group.attendanceSource] || group.attendanceSource || "-"}</Badge>
              <Badge size="sm" tone={group.tdsEnabled ? "primary" : "neutral"}>TDS {group.tdsEnabled ? "on" : "off"}</Badge>
            </div>
          </FullRow>
        )}
      </StepSection>

      {group && (
        <StepSection title="Pay profile" subtitle={`The values ${group.name} uses for this employee.`}>
          {!hasProfileFields && (
            <FullRow>
              <p className={styles.note}>This pay group needs no employee-specific values.</p>
            </FullRow>
          )}
          <StandardProfileFields group={group} data={data} errors={errors} required={requiredProfileKeys(group)} onChange={change} />
          <CustomProfileFields group={group} data={data} errors={errors} onChange={change} />
          <FullRow>
            <PayProfilePreview group={group} data={data} />
          </FullRow>
        </StepSection>
      )}

      {editingEmployeeId && <TaxDeclarationSection employeeId={editingEmployeeId} />}
    </WizardStep>
  );
};

export default SalaryDetailsForm;
