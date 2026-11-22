// Payslip Settings: company profile and logo, template (with PDF previews),
// fields shown, PDF password and when employees can see their payslips.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, ImageUp, RotateCcw } from "lucide-react";
import {
  Alert, Badge, Button, Card, FormField, Modal, Page, PageHeader, RadioGroup, Select, Skeleton, TextInput, Textarea,
  Toggle, useToast,
} from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { payslipApiService } from "../../../services/payslipApiService";
import styles from "./PayrollSettings.module.css";

const TEMPLATES = [
  { value: "CLASSIC", label: "Classic", text: "Bordered tables with the company header centred above the pay details." },
  { value: "MODERN", label: "Modern", text: "Blue header band with net pay highlighted and light section panels." },
  { value: "COMPACT", label: "Compact", text: "Dense single-page layout with smaller type for long pay structures." },
];
const TOGGLES = [
  { key: "show_pan", label: "PAN (masked)", description: "Only the last 4 characters are printed." },
  { key: "show_uan", label: "UAN" },
  { key: "show_bank", label: "Bank account (masked)", description: "Bank name, IFSC and the last 4 digits." },
  { key: "show_attendance", label: "Attendance summary", description: "Paid days, LOP days, days present." },
  { key: "show_leave_balance", label: "Leave balance", description: "Balance of each leave type for the year." },
  { key: "show_ytd", label: "Year-to-date totals", description: "Financial year totals per line and overall." },
  { key: "show_employer_contrib", label: "Employer contributions", description: "Employer PF / ESI shown separately." },
];
const PASSWORD_OPTIONS = [
  { value: "NONE", label: "No password" },
  { value: "PAN", label: "Employee PAN (capitals)" },
  { value: "DOB", label: "Date of birth (DDMMYYYY)" },
];
const RELEASE_OPTIONS = [
  { value: "APPROVED", label: "When the run is approved", description: "Employees see payslips of Approved and Paid runs." },
  { value: "PAID", label: "When the run is paid", description: "Employees see payslips only after the run is marked Paid." },
];
const FIELDS = [
  "company_name", "company_address", "company_cin", "company_gstin", "template", "show_pan", "show_uan", "show_bank",
  "show_attendance", "show_leave_balance", "show_ytd", "show_employer_contrib", "footer_note", "pdf_password", "release_on",
];
const TEXT_FIELDS = ["company_name", "company_address", "company_cin", "company_gstin", "footer_note"];

const toForm = (data) => Object.fromEntries(FIELDS.map((k) => [k, TEXT_FIELDS.includes(k) ? data[k] ?? "" : data[k]]));
const same = (a, b) => FIELDS.every((k) => String(a[k] ?? "") === String(b[k] ?? ""));

const PayslipSettingsContent = () => {
  const toast = useToast();
  const fileRef = useRef(null);
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [preview, setPreview] = useState(null); // { template, url, loading, error }

  const loadLogo = useCallback(async () => {
    try {
      const blob = await payslipApiService.getLogoBlob();
      setLogoUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
    } catch (err) {
      setLogoUrl(null);
    }
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payslipApiService.getPayslipSettings();
      setSaved(data);
      setForm(toForm(data));
      loadLogo();
    } catch (err) {
      setError(err.message || "Could not load payslip settings.");
    }
  }, [loadLogo]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => logoUrl && URL.revokeObjectURL(logoUrl), [logoUrl]);
  useEffect(() => () => preview?.url && URL.revokeObjectURL(preview.url), [preview]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = form && saved && !same(form, toForm(saved));

  const save = async () => {
    if (!form.company_name.trim()) {
      toast.error("Enter the company name.", "Not saved");
      return;
    }
    setSaving(true);
    try {
      const data = await payslipApiService.updatePayslipSettings(form);
      setSaved(data);
      setForm(toForm(data));
      toast.success("Payslip settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the payslip settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const onLogoPicked = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error("The logo must be 1 MB or smaller.", "Logo not uploaded");
      return;
    }
    setLogoBusy(true);
    try {
      const data = await payslipApiService.uploadLogo(file);
      setSaved((s) => ({ ...s, has_custom_logo: data.has_custom_logo }));
      await loadLogo();
      toast.success("Logo uploaded.");
    } catch (err) {
      toast.error(err.message || "Could not upload the logo.", "Logo not uploaded");
    } finally {
      setLogoBusy(false);
    }
  };

  const resetLogo = async () => {
    setLogoBusy(true);
    try {
      const data = await payslipApiService.resetLogo();
      setSaved((s) => ({ ...s, has_custom_logo: data.has_custom_logo }));
      await loadLogo();
      toast.success("Default logo restored.");
    } catch (err) {
      toast.error(err.message || "Could not reset the logo.");
    } finally {
      setLogoBusy(false);
    }
  };

  const openPreview = async (template) => {
    setPreview({ template, url: null, loading: true, error: "" });
    try {
      const blob = await payslipApiService.getPreviewBlob(template);
      const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      setPreview((p) => (p && p.template === template ? { ...p, url, loading: false } : p));
    } catch (err) {
      setPreview((p) => (p ? { ...p, loading: false, error: err.message || "Could not render the preview." } : p));
    }
  };

  if (!form) {
    return (
      <Page>
        {error ? (
          <Alert tone="danger" title="Payslip settings could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
            {error}
          </Alert>
        ) : (
          <>
            <Card><Skeleton lines={5} /></Card>
            <Card><Skeleton lines={3} /></Card>
          </>
        )}
      </Page>
    );
  }

  const previewTemplate = TEMPLATES.find((t) => t.value === preview?.template);

  return (
    <Page>
      <PageHeader subtitle="What payslip PDFs look like and when employees can download them from the portal." />

      <Card title="Company profile" subtitle="Printed at the top of every payslip">
        <FormGrid>
          <FormField label="Company name" required>
            <TextInput value={form.company_name} maxLength={200} onChange={(e) => set("company_name", e.target.value)} />
          </FormField>
          <FormField label="Logo" help="PNG, JPEG or GIF up to 1 MB. A wide logo on a transparent background works best.">
            <div className={styles.logoRow}>
              <div className={styles.logoBox}>
                {logoUrl ? <img src={logoUrl} alt="Payslip logo" /> : <Skeleton variant="rect" width={120} height={60} />}
              </div>
              <div className={styles.logoActions}>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif" hidden onChange={onLogoPicked} />
                <Button size="sm" iconLeft={ImageUp} loading={logoBusy} onClick={() => fileRef.current?.click()}>
                  Upload logo
                </Button>
                {saved.has_custom_logo ? (
                  <Button size="sm" variant="ghost" iconLeft={RotateCcw} disabled={logoBusy} onClick={resetLogo}>
                    Use default logo
                  </Button>
                ) : (
                  <p className={styles.hint}>Using the default Staunch logo.</p>
                )}
              </div>
            </div>
          </FormField>
          <FullRow>
            <FormField label="Address" optional help="One line per row, as it should appear on the payslip.">
              <Textarea rows={3} value={form.company_address} onChange={(e) => set("company_address", e.target.value)} />
            </FormField>
          </FullRow>
          <FormField label="CIN" optional>
            <TextInput value={form.company_cin} maxLength={30} onChange={(e) => set("company_cin", e.target.value.toUpperCase())} />
          </FormField>
          <FormField label="GSTIN" optional>
            <TextInput value={form.company_gstin} maxLength={20} onChange={(e) => set("company_gstin", e.target.value.toUpperCase())} />
          </FormField>
        </FormGrid>
      </Card>

      <Card title="Template" subtitle="Previews use the saved settings and sample employee data">
        {dirty && (
          <Alert tone="info" className={styles.hint}>Save your changes to see them in the preview.</Alert>
        )}
        <div className={styles.templates}>
          {TEMPLATES.map((t) => {
            const active = form.template === t.value;
            return (
              <div
                key={t.value}
                role="radio"
                aria-checked={active}
                tabIndex={0}
                className={`${styles.template} ${active ? styles.templateActive : ""}`}
                onClick={() => set("template", t.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    set("template", t.value);
                  }
                }}
              >
                <span className={styles.templateTitle}>
                  {t.label}
                  {active && <Badge tone="primary" size="sm">Selected</Badge>}
                </span>
                <span className={styles.templateText}>{t.text}</span>
                <span>
                  <Button size="sm" variant="soft" iconLeft={Eye} onClick={(e) => { e.stopPropagation(); openPreview(t.value); }}>
                    Preview
                  </Button>
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Fields on the payslip">
        <div className={styles.toggles}>
          {TOGGLES.map((t) => (
            <Toggle key={t.key} checked={Boolean(form[t.key])} onChange={(v) => set(t.key, v)} label={t.label} description={t.description} />
          ))}
        </div>
      </Card>

      <Card title="Release and protection">
        <FormGrid>
          <FullRow>
            <RadioGroup label="Employees can download payslips" variant="cards" direction="row" options={RELEASE_OPTIONS}
              value={form.release_on} onChange={(v) => set("release_on", v)} />
          </FullRow>
          <FormField label="PDF password" help="Applies to payslips employees download from the portal. Without a PAN or date of birth on file the PDF is not protected.">
            <Select options={PASSWORD_OPTIONS} value={form.pdf_password} isSearchable={false} onChange={(v) => set("pdf_password", v || "NONE")} />
          </FormField>
          <FormField label="Footer note" optional>
            <Textarea rows={2} value={form.footer_note} onChange={(e) => set("footer_note", e.target.value)} />
          </FormField>
        </FormGrid>
      </Card>

      <StickyActions start={dirty ? "You have unsaved changes." : "All changes saved."}>
        <Button onClick={() => setForm(toForm(saved))} disabled={!dirty || saving}>Discard changes</Button>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save payslip settings</Button>
      </StickyActions>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        size="xl"
        title={`${previewTemplate?.label || ""} template preview`}
        subtitle="Sample data with the saved company profile and field settings"
        bodyClassName={styles.previewBody}
      >
        {preview?.loading && <Skeleton variant="rect" height={480} />}
        {preview?.error && <Alert tone="danger" title="Preview failed">{preview.error}</Alert>}
        {preview?.url && <iframe title="Payslip preview" src={preview.url} className={styles.previewFrame} />}
      </Modal>
    </Page>
  );
};

export default PayslipSettingsContent;
