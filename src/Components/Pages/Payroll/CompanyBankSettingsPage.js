// Settings > Payroll > Company Bank: the company's own disbursement (debit) account used
// when generating the salary bank file (Payroll > Pay Batch). Company-wide, not an employee's account.
import React, { useEffect, useState } from "react";
import { companyBankConfigApiService } from "../../../services/companyBankConfigApiService";
import { Alert, Button, Card, FormField, Page, PageHeader, Skeleton, TextInput, useToast } from "../../../ui";
import { FormGrid } from "../../Shared/FormLayout";
import styles from "./CompanyBankSettingsPage.module.css";

const PLACEHOLDER_ACCOUNT_NUMBER = "0000000000";
const REQUIRED = {
  companyCode: "Company code is required.",
  debitAccountBankName: "Bank name is required.",
  debitAccountNumber: "Debit account number is required.",
};

const FieldSkeleton = () => (
  <div className={styles.fieldSkeleton}>
    <Skeleton width={120} />
    <Skeleton variant="rect" height={38} />
  </div>
);

const CompanyBankSettingsPage = () => {
  const toast = useToast();
  const [form, setForm] = useState({ companyCode: "", debitAccountNumber: "", debitAccountBankName: "", isActive: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    companyBankConfigApiService
      .getConfig()
      .then((config) => {
        if (!cancelled) setForm(config);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load company bank settings.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const missing = Object.keys(REQUIRED).filter((key) => !(form[key] || "").trim());
    if (missing.length > 0) {
      setFieldErrors(Object.fromEntries(missing.map((key) => [key, REQUIRED[key]])));
      document.getElementById(missing[0])?.focus();
      return;
    }
    if (!/^[0-9]+$/.test(form.debitAccountNumber.trim())) {
      setFieldErrors({ debitAccountNumber: "Debit account number should contain digits only." });
      return;
    }
    setFieldErrors({});

    setSaving(true);
    try {
      const updated = await companyBankConfigApiService.updateConfig({
        ...form,
        companyCode: form.companyCode.trim(),
        debitAccountNumber: form.debitAccountNumber.trim(),
        debitAccountBankName: form.debitAccountBankName.trim(),
      });
      setForm(updated);
      toast.success("This account will be used as the debit account in generated bank files.", "Saved");
    } catch (err) {
      toast.error(err.message || "Failed to save company bank settings.", "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const isPlaceholder = form.debitAccountNumber === PLACEHOLDER_ACCOUNT_NUMBER;

  return (
    <Page>
      <PageHeader
        title="Company bank account"
        subtitle="The account salaries are paid from. Used as the debit account in every bank file generated under Payroll > Pay Batch."
      />

      {error && <Alert tone="danger" title="Could not load company bank settings">{error}</Alert>}
      {!loading && isPlaceholder && (
        <Alert tone="warning" title="Placeholder account">
          This is still the seeded placeholder account (0000000000). Replace it with your real ICICI current account
          before generating a bank file you intend to actually submit for disbursement.
        </Alert>
      )}

      <Card
        as="form"
        noValidate
        onSubmit={handleSubmit}
        title="Debit account"
        subtitle="Company-wide setting, not an employee's bank account"
        footer={
          <div className={styles.footer}>
            <Button type="submit" variant="primary" loading={saving} disabled={loading}>
              Save
            </Button>
          </div>
        }
      >
        {loading ? (
          <FormGrid>
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
          </FormGrid>
        ) : (
          <FormGrid>
            <FormField label="Company code" required error={fieldErrors.companyCode} help="Short code used in generated bank file names (e.g. STAUNCH).">
              <TextInput id="companyCode" value={form.companyCode ?? ""} onChange={handleChange("companyCode")} maxLength={20} />
            </FormField>
            <FormField label="Bank name" required error={fieldErrors.debitAccountBankName}>
              <TextInput id="debitAccountBankName" value={form.debitAccountBankName ?? ""} onChange={handleChange("debitAccountBankName")} maxLength={150} />
            </FormField>
            <FormField
              label="Debit account number"
              required
              error={fieldErrors.debitAccountNumber}
              help="Digits only - your company's real ICICI current account number."
            >
              <TextInput
                id="debitAccountNumber"
                value={form.debitAccountNumber ?? ""}
                onChange={handleChange("debitAccountNumber")}
                maxLength={40}
                inputMode="numeric"
                autoComplete="off"
                inputClassName={styles.mono}
              />
            </FormField>
          </FormGrid>
        )}
      </Card>
    </Page>
  );
};

export default CompanyBankSettingsPage;
