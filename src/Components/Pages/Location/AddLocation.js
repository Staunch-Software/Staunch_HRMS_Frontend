// Quick "add work location" page opened from the employee wizard (/app/locations/add).
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReferenceData } from "../../../Contexts/ReferenceDataContext";
import { Button, Card, FormField, PageHeader, TextInput } from "../../../ui";
import styles from "../Organisation/Organisation.module.css";

const AddLocation = () => {
  const [locationName, setLocationName] = useState("");
  const { addLocation } = useReferenceData();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!locationName.trim()) {
      setError("Location name cannot be empty.");
      return;
    }
    setError("");
    addLocation(locationName.trim());
    // Back to the previous page (the employee form).
    navigate(-1);
  };

  return (
    <div className={styles.formPage}>
      <PageHeader
        breadcrumbs={[{ label: "Locations", to: "/app/organisation/locations" }, { label: "Add location" }]}
        title="Add work location"
        subtitle="The new location is available in the employee form straight away."
      />
      <form onSubmit={handleSubmit} noValidate>
        <Card
          title="Location"
          footer={
            <div className={styles.footerActions}>
              <Button onClick={() => navigate(-1)}>Cancel</Button>
              <Button type="submit" variant="primary">Add location</Button>
            </div>
          }
        >
          <FormField label="Location name" required error={error}>
            <TextInput
              id="locationName"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              autoFocus
            />
          </FormField>
        </Card>
      </form>
    </div>
  );
};

export default AddLocation;
