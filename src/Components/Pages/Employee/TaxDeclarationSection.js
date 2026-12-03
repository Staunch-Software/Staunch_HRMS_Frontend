// Income tax (TDS) inputs for an existing employee, saved on their own (not
// by the wizard's Save & Continue): regime for the current financial year,
// HR-verified old-regime deductions, previous employer income and TDS, plus
// the projection a payroll run would use.
import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save } from "lucide-react";
import { Alert, Button, FormField, KeyValue, NumberInput, Select, Skeleton, formatCurrency, formatDate, useToast } from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { taxApiService, financialYearFor } from "../../../services/taxApiService";
import { StepSection } from "./WizardStep";
import styles from "./SalaryDetails.module.css";

const blank = { regimeChoice: "New", oldRegimeDeductions: "", previousEmployerIncome: "", previousEmployerTds: "" };
const str = (value) => (value === null || value === undefined ? "" : String(value));
const REGIMES = [
  { value: "New", label: "New regime (default)" },
  { value: "Old", label: "Old regime (employee opted in)" },
];
const GROSS_SOURCE_TEXT = {
  query: "the monthly gross entered above",
  latest_run: "the gross from the latest payroll run",
  none: "no monthly gross (no payroll run yet; enter one above)",
};
const money = (v) => formatCurrency(v || 0);

const TaxDeclarationSection = ({ employeeId }) => {
  const toast = useToast();
  const financialYear = financialYearFor();
  const [form, setForm] = useState({ ...blank, previewGross: "" });
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(null);

  const loadPreview = useCallback(
    (gross) =>
      taxApiService
        .getPreview(employeeId, gross)
        .then(setPreview)
        .catch((err) => setError(err.message || "Could not load the TDS preview.")),
    [employeeId]
  );

  useEffect(() => {
    setLoading(true);
    taxApiService
      .getDeclaration(employeeId, financialYear)
      .then((d) => setForm((prev) => ({
        ...prev,
        regimeChoice: d.regimeChoice || "New",
        oldRegimeDeductions: str(d.oldRegimeDeductions),
        previousEmployerIncome: str(d.previousEmployerIncome),
        previousEmployerTds: str(d.previousEmployerTds),
      }), setOpening(d.openingThrough ? d : null)))
      .then(() => loadPreview(""))
      .catch((err) => setError(err.message || "Could not load the tax declaration."))
      .finally(() => setLoading(false));
  }, [employeeId, financialYear, loadPreview]);

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const amount = (name) => (e) => {
    const { value } = e.target;
    if (value === "" || /^[0-9]*\.?[0-9]*$/.test(value)) set(name, value);
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await taxApiService.saveDeclaration(employeeId, financialYear, {
        ...form,
        oldRegimeDeductions: form.regimeChoice === "Old" ? form.oldRegimeDeductions : "",
      });
      toast.success(`Tax declaration for FY ${financialYear} saved.`);
      await loadPreview(form.previewGross);
    } catch (err) {
      toast.error(err.message || "Could not save the tax declaration.", "Tax details not saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepSection
      grid={false}
      title={`Income tax (TDS), FY ${financialYear}`}
      subtitle="Saved with its own button, separately from the employee."
      actions={<Button size="sm" variant="primary" iconLeft={Save} loading={saving} disabled={loading} onClick={handleSave}>Save tax details</Button>}
    >
      <div className={styles.stack}>
        {error && <Alert tone="danger">{error}</Alert>}
        {opening && (
          <Alert tone="info" title="Paid before this system">
            {money(opening.openingGross)} gross and {money(opening.openingTds)} TDS from April up to{" "}
            {formatDate(opening.openingThrough, "month")}, from the go-live import.
            Counted as already paid in the TDS projection.
          </Alert>
        )}
        <FormGrid>
          <FormField label="Tax regime">
            <Select isSearchable={false} options={REGIMES} value={form.regimeChoice} onChange={(v) => set("regimeChoice", v || "New")} isDisabled={loading} />
          </FormField>
          {form.regimeChoice === "Old" ? (
            <FormField label="Old regime deductions" help="Verified total of 80C, 80D, HRA exemption etc., already capped.">
              <NumberInput prefix="₹" value={form.oldRegimeDeductions} onChange={amount("oldRegimeDeductions")} disabled={loading} />
            </FormField>
          ) : <div />}
          <FormField label="Previous employer income (this FY)" optional>
            <NumberInput prefix="₹" value={form.previousEmployerIncome} onChange={amount("previousEmployerIncome")} disabled={loading} />
          </FormField>
          <FormField label="Previous employer TDS (this FY)" optional>
            <NumberInput prefix="₹" value={form.previousEmployerTds} onChange={amount("previousEmployerTds")} disabled={loading} />
          </FormField>
          <FormField label="Monthly gross for the preview" optional help="Blank = the latest payroll run.">
            <NumberInput prefix="₹" value={form.previewGross} onChange={amount("previewGross")} disabled={loading} />
          </FormField>
          <div className={styles.alignEnd}>
            <Button iconLeft={RefreshCw} disabled={loading} onClick={() => { setError(""); loadPreview(form.previewGross); }}>
              Refresh preview
            </Button>
          </div>
          <FullRow>
            {loading && <Skeleton lines={2} />}
            {!loading && preview && (
              <div className={styles.stack}>
                <KeyValue
                  columns={4}
                  items={[
                    { label: "Annual projection", value: money(preview.annualProjection) },
                    { label: "Taxable income", value: money(preview.taxableIncome) },
                    { label: "Annual tax", value: money(preview.annualTax) },
                    { label: "Monthly TDS", value: money(preview.monthlyTds) },
                  ]}
                />
                <p className={styles.note}>
                  {preview.regime} regime. Projection = paid so far this year {money(preview.ytdGross)} + {preview.monthsRemaining} months
                  at {money(preview.currentMonthGross)}, from {GROSS_SOURCE_TEXT[preview.grossSource] || preview.grossSource}. TDS already
                  deducted: {money(preview.ytdTds)}.
                </p>
                {preview.warning && <Alert tone="warning">{preview.warning}</Alert>}
              </div>
            )}
          </FullRow>
        </FormGrid>
      </div>
    </StepSection>
  );
};

export default TaxDeclarationSection;
