// Add a designation inside a department (/app/organisation/designations/add).
import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { Alert, Button, Card, FormField, PageHeader, Select, TextInput } from "../../../ui";
import { FormGrid } from "../../Shared/FormLayout";
import styles from "../Organisation/Organisation.module.css";

const LIST_PATH = "/app/organisation/designations";

const AddDesignation = () => {
  const { departments, addDesignation } = useDepartments();
  const navigate = useNavigate();
  const location = useLocation();
  const [designationName, setDesignationName] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(location.state?.departmentId || "");
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState({});

  const departmentOptions = useMemo(() => {
    if (!departments || departments.length === 0) {
      return [{ value: "", label: "No departments available", isDisabled: true }];
    }
    return departments
      .map((dept) => ({ value: dept.id, label: `${dept.name} (${dept.code})` }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [departments]);

  const handleNameChange = (e) => {
    setDesignationName(e.target.value);
    if (formErrors.designationName) setFormErrors((prev) => ({ ...prev, designationName: null }));
  };

  const handleDepartmentChange = (value) => {
    setSelectedDepartmentId(value ?? "");
    if (formErrors.departmentId) setFormErrors((prev) => ({ ...prev, departmentId: null }));
  };

  const validate = () => {
    const tempErrors = {};
    if (!designationName.trim()) tempErrors.designationName = "Designation name cannot be empty.";
    else if (designationName.length > 100) tempErrors.designationName = "Designation name cannot exceed 100 characters.";
    if (!selectedDepartmentId) tempErrors.departmentId = "Please select the department this designation belongs to.";
    setFormErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    try {
      addDesignation({ name: designationName.trim(), departmentId: selectedDepartmentId });
      navigate(LIST_PATH);
    } catch (err) {
      console.error("Error adding designation:", err);
      setError(err.message || "Failed to add designation. Please check the console.");
    }
  };

  return (
    <div className={styles.formPage}>
      <PageHeader
        breadcrumbs={[{ label: "Designations", to: LIST_PATH }, { label: "Add designation" }]}
        title="Add designation"
        subtitle="A designation belongs to one department."
      />
      <form onSubmit={handleSubmit} noValidate>
        <Card
          title="Designation details"
          footer={
            <div className={styles.footerActions}>
              <Button onClick={() => navigate(LIST_PATH)}>Cancel</Button>
              <Button type="submit" variant="primary">Add designation</Button>
            </div>
          }
        >
          <div className={styles.formStack}>
            {error && <Alert tone="danger">{error}</Alert>}
            <FormGrid>
              <FormField label="Department" required error={formErrors.departmentId}>
                <Select inputId="departmentId" name="departmentId" options={departmentOptions} isClearable
                  value={selectedDepartmentId || null} onChange={handleDepartmentChange} placeholder="Select department" />
              </FormField>
              <FormField label="Designation name" required error={formErrors.designationName}>
                <TextInput id="designationName" name="designationName" value={designationName} onChange={handleNameChange}
                  placeholder="e.g., Senior Software Engineer" maxLength={100} autoFocus />
              </FormField>
            </FormGrid>
          </div>
        </Card>
      </form>
    </div>
  );
};

export default AddDesignation;
