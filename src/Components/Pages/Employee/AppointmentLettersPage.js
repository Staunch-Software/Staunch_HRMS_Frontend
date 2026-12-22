import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase, Building2, CalendarDays, Eye, FileText, Home, Lock, Mail, MapPin, Phone, Plus, RefreshCw, Save, Send,
  UserCheck, Users,
} from "lucide-react";
import {
  Alert, Avatar, Badge, Button, Card, EmptyState, FormField, Page, PageHeader, SegmentedControl, Select,
  Skeleton, StatusPill, TextInput, Textarea,
} from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { apiGet } from "../../../services/apiClient";
import { appointmentLetterApi, previewBlobUrl } from "../../../services/appointmentLetterApi";
import styles from "./AppointmentLettersPage.module.css";

const EARNINGS = [
  ["basic", "Basic Salary"], ["hra", "HRA"],
  ["special_allowance", "Special Allowance"], ["other_allowances", "Other Allowances"],
];
const EMPLOYER = [
  ["employer_pf", "Employer PF"], ["employer_esi", "Employer ESI"],
  ["other_employer_benefits", "Other Employer Benefits"],
];
const DEDUCTIONS = [["employee_pf", "Employee PF"], ["employee_esi", "Employee ESI"]];
const AMOUNT_KEYS = [...EARNINGS, ...EMPLOYER, ...DEDUCTIONS].map(([key]) => key);
const INLINE_FIELDS = new Set([
  ...AMOUNT_KEYS, "currency", "issue_date", "probation_period", "notice_period", "working_hours",
  "authorized_signatory_name", "authorized_signatory_title", "other_conditions",
]);
const STATUS_TEXT = {
  DRAFT: "Draft", PENDING_MANAGER: "Pending manager approval", PENDING_HR: "Pending HR approval",
  APPROVED: "Approved — ready to publish", REJECTED: "Rejected", PUBLISHED: "Published",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const cents = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number * 100) : 0;
};
const money = (amountCents) => (amountCents / 100).toLocaleString("en-IN", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const joinText = (value) => (Array.isArray(value) ? value.join("\n") : value || "");
const fmtDate = (iso) => {
  const [y, m, d] = String(iso || "").slice(0, 10).split("-");
  return y && m && d ? `${d} ${MONTHS[parseInt(m, 10) - 1]} ${y}` : "";
};
const EMAIL_TEXT = {
  QUEUED: "Queued", SENT: "Sent", FAILED: "Failed", SKIPPED: "Skipped (no personal email address)",
  NOT_QUEUED: "Not queued",
};
const EMAIL_TONE = { QUEUED: "primary", SENT: "success", FAILED: "danger", SKIPPED: "warning", NOT_QUEUED: "warning" };
const fmtDateTime = (value) => (value ? new Date(value).toLocaleString() : "");

const NotAvailable = () => <span className={styles.na}>Not available</span>;

const Fact = ({ icon: Icon, label, children, note, wide }) => (
  <div className={`${styles.fact} ${wide ? styles.factWide : ""}`}>
    <Icon className={styles.factIcon} aria-hidden="true" />
    <div>
      <p className={styles.factLabel}>{label}</p>
      <p className={styles.factValue}>{children}</p>
      {note && <p className={styles.factNote}>{note}</p>}
    </div>
  </div>
);

const EmployeeProfileCard = ({ snapshot }) => {
  const manager = snapshot.reporting_manager
    ? `${snapshot.reporting_manager}${snapshot.reporting_manager_code ? ` (${snapshot.reporting_manager_code})` : ""}`
    : "";
  const show = (value) => value || <NotAvailable />;
  return (
    <div className={styles.profile}>
      <div className={styles.profileHead}>
        <Avatar name={snapshot.name || ""} size="xl" />
        <div>
          <p className={styles.profileName}>{snapshot.name || <NotAvailable />}</p>
          <p className={styles.profileSub}>
            <span>Employee ID</span> <Badge tone="primary" size="sm">{snapshot.employee_code || "Not available"}</Badge>
          </p>
        </div>
        <Badge className={styles.readOnly} icon={Lock} tone="neutral" size="sm">Read-only · Employee Master</Badge>
      </div>
      <div className={styles.facts}>
        <Fact icon={Briefcase} label="Designation">{show(snapshot.designation)}</Fact>
        <Fact icon={Building2} label="Department">{show(snapshot.department)}</Fact>
        <Fact icon={CalendarDays} label="Date of joining">{show(fmtDate(snapshot.joining_date))}</Fact>
        <Fact icon={MapPin} label="Work location">{show(snapshot.work_location)}</Fact>
        <Fact icon={UserCheck} label="Employment type">{show(snapshot.employment_type)}</Fact>
        <Fact
          icon={Users} label="Reporting manager"
          note={manager ? null : "No reporting manager is set for this employee in Employee Master."}
        >
          {show(manager)}
        </Fact>
        <Fact icon={Mail} label="Official email">{show(snapshot.work_email)}</Fact>
        <Fact icon={Mail} label="Personal email">{show(snapshot.personal_email)}</Fact>
        <Fact icon={Phone} label="Mobile number">{show(snapshot.mobile_number)}</Fact>
        {snapshot.client && (
          <Fact icon={Building2} label="Client">
            {snapshot.client}{snapshot.client_branch ? ` · ${snapshot.client_branch}` : ""}
          </Fact>
        )}
        <Fact icon={Home} label="Address" wide>{show(snapshot.address)}</Fact>
      </div>
    </div>
  );
};

const AmountRow = ({ label, field, required, value, disabled, error, hint, onChange }) => (
  <div className={styles.amountRow}>
    <span className={styles.amountLabel}>
      {label}{required && <span className={styles.required} aria-hidden="true">*</span>}
    </span>
    <TextInput
      size="sm" inputMode="decimal" placeholder="0.00" aria-label={label} name={field}
      value={value || ""} disabled={disabled} invalid={Boolean(error)}
      onChange={(event) => onChange(field, event.target.value)}
    />
    {error && <p className={styles.rowError}>{error}</p>}
    {!error && hint && <p className={styles.rowHint}>{hint}</p>}
  </div>
);

const AVAILABILITY_HINT = { NOT_APPLICABLE: "Not applicable", NOT_IN_PAY_GROUP: "Not in this pay group" };
const SOURCE_LABEL = {
  PAYROLL_PROFILE: "Payroll pay profile", PAYROLL_STRUCTURE: "Payroll salary structure", MANUAL: "Entered manually",
};

const PayrollBanner = ({ state, payroll, saved, source, edited, onConfirmProfile, disabled }) => {
  if (state === "loading") return <div className={styles.banner}><Skeleton lines={2} /></div>;
  if (state === "error") {
    return <Alert tone="danger">Could not load compensation from Payroll. Refresh from payroll, or enter the amounts manually.</Alert>;
  }
  if (payroll && payroll.status === "NO_PROFILE_ON_DATE") {
    return (
      <Alert tone="warning" title={`No pay profile was in force on ${fmtDate(payroll.as_of)}`}>
        {payroll.message}
        <ul className={styles.candidates}>
          {(payroll.candidates || []).map((c) => (
            <li key={c.id}>
              <span>
                {c.pay_group_name || c.pay_group_code} - effective {fmtDate(c.effective_from)}
                {c.effective_to ? ` to ${fmtDate(c.effective_to)}` : " (open-ended)"}
                {c.relation === "AFTER_DATE" ? " - starts after the selected date" : ""}
              </span>
              <Button size="sm" disabled={disabled} onClick={() => onConfirmProfile(c.id)}>
                Use this profile (effective {fmtDate(c.effective_from)})
              </Button>
            </li>
          ))}
        </ul>
      </Alert>
    );
  }
  if (payroll && payroll.status !== "OK") {
    return (
      <Alert tone="warning" title="No compensation found in Payroll">
        {payroll.message} Nothing has been filled in. Enter the amounts manually, or fix the payroll set-up and refresh.
      </Alert>
    );
  }
  const info = payroll || saved;
  if (!info) return null;
  const profile = info.profile;
  const calculated = info.calculated_at;
  return (
    <div className={styles.banner}>
      <p className={styles.bannerTitle}>
        <Badge tone="primary" size="sm">{SOURCE_LABEL[source] || source}</Badge>
        {profile?.pay_group_code && <span> {profile.pay_group_name || profile.pay_group_code} ({profile.pay_group_code})</span>}
        {edited && <Badge tone="warning" size="sm">Edited after import</Badge>}
      </p>
      <p className={styles.bannerMeta}>
        {profile?.effective_from && `Pay profile effective ${fmtDate(profile.effective_from)}. `}
        {info.basis || ""}
        {calculated && ` ${payroll ? "Calculated" : "Frozen"} ${fmtDateTime(calculated)}.`}
      </p>
      {(info.warnings || []).map((w) => <p key={w} className={styles.bannerWarn}>{w}</p>)}
      {(info.other_deductions || []).length > 0 && (
        <p className={styles.bannerMeta}>
          Other employee deductions (reference only, not part of CTC):{" "}
          {info.other_deductions.map((d) => `${d.name || d.label} ${d.amount}`).join(", ")}
        </p>
      )}
    </div>
  );
};

const AppointmentLettersPage = () => {
  const [employees, setEmployees] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);
  const [standard, setStandard] = useState(null);
  const [rows, setRows] = useState([]);
  const [current, setCurrent] = useState(null);
  const [emailDelivery, setEmailDelivery] = useState(null);
  const [employeeId, setEmployeeId] = useState(null);
  const [context, setContext] = useState(null);
  const [contextState, setContextState] = useState("idle");
  const [templateId, setTemplateId] = useState(null);
  const [sourceType, setSourceType] = useState("TEMPLATE");
  const [uploadFile, setUploadFile] = useState(null);
  const [managerId, setManagerId] = useState(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [compensation, setCompensation] = useState({ currency: "INR" });
  const [compensationSource, setCompensationSource] = useState("MANUAL");
  const [terms, setTerms] = useState({});
  const [payrollState, setPayrollState] = useState("idle");
  const [payroll, setPayroll] = useState(null);
  const [savedReference, setSavedReference] = useState(null);
  const [compEdited, setCompEdited] = useState(false);
  const [confirmRefresh, setConfirmRefresh] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState("");
  const payrollSeq = useRef(0);
  const [comment, setComment] = useState("");
  const [preview, setPreview] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [problems, setProblems] = useState([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const [employeeRows, templateRows, letterRows] = await Promise.all([
      apiGet("/employees"), appointmentLetterApi.templates(), appointmentLetterApi.list(),
    ]);
    setEmployees(employeeRows);
    setTemplates(templateRows);
    setTemplatesLoaded(true);
    setRows(letterRows);
  }, []);
  // No approved template yet: HR reads the built-in wording (sample values, this company's
  // name and logo) and approves it here.
  const needsStandard = templatesLoaded && templates.length === 0;
  useEffect(() => {
    if (!needsStandard) return undefined;
    let url = null;
    let cancelled = false;
    appointmentLetterApi.standardTemplate()
      .then((data) => {
        if (cancelled) return;
        url = previewBlobUrl(data.pdf_base64);
        setStandard({ ...data, url });
      })
      .catch((err) => { if (!cancelled) setError(err.message || "Could not load the standard template."); });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [needsStandard]);
  useEffect(() => {
    load().catch((err) => setError(err.message || "Could not load Appointment Letters."));
  }, [load]);
  const publishedId = current?.status === "PUBLISHED" ? current.id : null;
  useEffect(() => {
    setEmailDelivery(null);
    if (!publishedId) return undefined;
    let cancelled = false;
    appointmentLetterApi.emailStatus(publishedId)
      .then((data) => { if (!cancelled) setEmailDelivery(data); })
      .catch(() => { if (!cancelled) setEmailDelivery({ status: "UNKNOWN" }); });
    return () => { cancelled = true; };
  }, [publishedId]);
  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url); }, [preview]);
  useEffect(() => {
    if (!current && templates.length === 1) setTemplateId((old) => old || templates[0].id);
  }, [current, templates]);

  const loadContext = useCallback(async (id, keepManager) => {
    if (!id) { setContext(null); setContextState("idle"); return; }
    setContextState("loading");
    try {
      const data = await appointmentLetterApi.employeeContext(id);
      setContext(data);
      setContextState("ready");
      if (!keepManager) setManagerId(data.employee?.reporting_manager_id || null);
    } catch (err) {
      setContext(null);
      setContextState("error");
    }
  }, []);

  const run = async (operation) => {
    setBusy(true);
    setError("");
    setProblems([]);
    setNotice("");
    try { await operation(); }
    catch (err) {
      setError(err.message || "The action failed.");
      setProblems(err.detail?.problems || []);
    } finally { setBusy(false); }
  };
  const approveStandard = () => run(async () => {
    await appointmentLetterApi.approveStandardTemplate();
    setStandard(null);
    await load();
    setNotice("The standard template is approved. You can now generate Appointment Letters.");
  });

  const loadDetail = async (id) => {
    const data = await appointmentLetterApi.detail(id);
    setCurrent(data);
    setEmployeeId(data.employee_id);
    setTemplateId(data.template_id);
    setSourceType(data.source_type || "TEMPLATE");
    setUploadFile(null);
    setManagerId(data.manager_employee_id || null);
    setOverrideReason("");
    const saved = data.compensation || {};
    setCompensation({
      currency: saved.currency || "INR",
      ...Object.fromEntries(AMOUNT_KEYS.map((key) => [key, saved[key] && Number(saved[key]) ? saved[key] : ""])),
    });
    setCompensationSource(saved.source || "MANUAL");
    payrollSeq.current += 1;
    setSavedReference(saved.payroll_reference || null);
    setPayroll(null); setPayrollState("idle"); setConfirmRefresh(false);
    setCompEdited(Boolean(saved.payroll_reference?.edited_after_import));
    const savedTerms = data.terms || {};
    const { terms_and_conditions: legacy, terms: legacyTerms, ...currentTerms } = savedTerms;
    setTerms({ ...currentTerms, other_conditions: joinText(savedTerms.other_conditions || legacy || legacyTerms) });
    setComment("");
    setPreview(null);
    setDirty(false);
    await loadContext(data.employee_id, true);
  };

  const touch = () => { setDirty(true); setPreview(null); };
  const changeAmount = (key, value) => {
    setCompensation((old) => ({ ...old, [key]: value }));
    if (key !== "currency") setCompEdited(true);
    touch();
  };
  const changeTerm = (key, value) => {
    setTerms((old) => ({ ...old, [key]: value }));
    touch();
  };
  const applyPayroll = useCallback((data) => {
    const amounts = data.fields || {};
    setCompensation((old) => ({
      currency: old.currency || "INR",
      ...Object.fromEntries(AMOUNT_KEYS.map((key) => [key, amounts[key] || ""])),
    }));
    setCompensationSource(data.status === "OK" ? data.source : "MANUAL");
    setCompEdited(false);
  }, []);

  const fetchPayroll = useCallback(async (id, asOf, profileId) => {
    const seq = ++payrollSeq.current;
    setPayrollState("loading");
    setConfirmRefresh(false);
    try {
      const data = await appointmentLetterApi.payrollStructure(id, asOf || undefined, profileId || undefined);
      if (seq !== payrollSeq.current) return;
      setPayroll(data);
      setPayrollState("ready");
      applyPayroll(data);
    } catch (err) {
      if (seq !== payrollSeq.current) return;
      setPayroll(null);
      setPayrollState("error");
    }
  }, [applyPayroll]);

  const chooseEmployee = (value) => {
    setEmployeeId(value);
    setDirty(true);
    setSavedReference(null);
    setEffectiveDate("");
    loadContext(value, false);
    if (value) fetchPayroll(value);
    else { payrollSeq.current += 1; setPayroll(null); setPayrollState("idle"); }
  };

  const totals = useMemo(() => {
    const sum = (list) => list.reduce((total, [key]) => total + cents(compensation[key]), 0);
    const gross = sum(EARNINGS);
    return { ready: cents(compensation.basic) > 0, gross, ctc: gross + sum(EMPLOYER) };
  }, [compensation]);

  const referenceForSave = () => {
    const base = payroll && payroll.status === "OK"
      ? {
        as_of: payroll.as_of, calculated_at: payroll.calculated_at, basis: payroll.basis, profile: payroll.profile,
        flags: payroll.flags, confirmation: payroll.confirmation, payroll_ctc: payroll.payroll_ctc, other_deductions: payroll.other_deductions,
        warnings: payroll.warnings,
      }
      : savedReference;
    return base ? { ...base, edited_after_import: compEdited } : null;
  };

  const payload = () => ({
    employee_id: employeeId, source_type: sourceType,
    template_id: sourceType === "TEMPLATE" ? templateId : null,
    compensation: sourceType === "TEMPLATE"
      ? { currency: compensation.currency, source: compensationSource,
        ...(referenceForSave() ? { payroll_reference: referenceForSave() } : {}),
        ...Object.fromEntries(AMOUNT_KEYS.map((key) => [key, compensation[key] || "0"])) }
      : {},
    terms: sourceType === "TEMPLATE" ? terms : {},
  });

  const save = () => run(async () => {
    const result = current
      ? await appointmentLetterApi.edit(current.id, payload())
      : await appointmentLetterApi.create(payload());
    await load();
    await loadDetail(result.id);
    setNotice("Draft saved from the latest Employee Master details.");
  });
  const generate = () => run(async () => {
    await appointmentLetterApi.generate(current.id);
    await loadDetail(current.id);
    await load();
  });
  const upload = () => run(async () => {
    await appointmentLetterApi.upload(current.id, uploadFile);
    await loadDetail(current.id);
    await load();
  });
  const showPdf = () => run(async () => {
    if (current.status === "DRAFT") {
      const result = await appointmentLetterApi.preview(current.id);
      setPreview({ url: previewBlobUrl(result.pdf_base64), token: result.preview_token });
    } else {
      const { blob } = await appointmentLetterApi.hrPdf(current.id);
      setPreview({ url: URL.createObjectURL(blob) });
    }
  });
  const previewUnsaved = () => run(async () => {
    const body = payload();
    const result = await appointmentLetterApi.previewTemplate(templateId, {
      employee_id: employeeId, compensation: body.compensation, terms: body.terms,
    });
    setPreview({ url: previewBlobUrl(result.pdf_base64) });
    setNotice("This preview uses unsaved values. Save the draft and generate the PDF to submit it.");
  });
  const refreshAfter = (operation) => run(async () => {
    await operation();
    await load();
    await loadDetail(current.id);
  });
  const newLetter = () => {
    setCurrent(null); setEmployeeId(null); setContext(null); setContextState("idle");
    setTemplateId(null); setManagerId(null); setOverrideReason("");
    setSourceType("TEMPLATE"); setUploadFile(null);
    setCompensation({ currency: "INR" }); setCompensationSource("MANUAL"); setTerms({});
    payrollSeq.current += 1;
    setPayroll(null); setPayrollState("idle"); setSavedReference(null); setCompEdited(false); setConfirmRefresh(false);
    setPreview(null); setComment(""); setDirty(false); setError(""); setProblems([]); setNotice("");
  };

  const employeeOptions = employees.map((e) => ({
    value: e.id, label: `${e.first_name} ${e.last_name || ""} (${e.employee_code})`.replace("  ", " "),
  }));
  const approvers = context?.approvers || [];
  const approverOptions = approvers.map((a) => ({
    value: a.id, label: `${a.name} (${a.employee_code})${a.is_reporting_manager ? " — reporting manager" : ""}`,
  }));
  const reportingManagerId = context?.employee?.reporting_manager_id || null;
  const needsReason = Boolean(managerId) && managerId !== reportingManagerId;
  const editable = !current || current.status === "DRAFT";
  const snapshot = current?.employee || context?.employee || null;
  const missing = contextState === "ready" ? context.missing_fields || [] : [];
  const openLetter = !current && context?.open_letter;
  const isTemplate = sourceType === "TEMPLATE";
  const canSave = editable && !busy && employeeId && missing.length === 0 && !openLetter
    && (!isTemplate || templateId);
  const fieldErrors = Object.fromEntries(problems.map((p) => [p.field, p.message]));
  const otherProblems = problems.filter((p) => !INLINE_FIELDS.has(p.field));
  const selectedTemplate = templates.find((t) => t.id === templateId);

  const submit = () => refreshAfter(() => appointmentLetterApi.submit(current.id, {
    manager_employee_id: managerId, preview_token: preview.token,
    ...(needsReason ? { manager_override_reason: overrideReason.trim() } : {}),
  }));

  const termField = (key, label, props = {}) => (
    <FormField label={label} required={props.required} optional={props.optional} error={fieldErrors[key]}>
      <TextInput
        type={props.type || "text"} value={terms[key] || ""} disabled={!editable} placeholder={props.placeholder}
        onChange={(event) => changeTerm(key, event.target.value)}
      />
    </FormField>
  );

  const amountGroup = (title, list) => (
    <div className={styles.group}>
      <h4 className={styles.groupTitle}>{title}</h4>
      {list.map(([key, label]) => (
        <AmountRow
          key={key} field={key} label={label} required={key === "basic"} value={compensation[key]}
          disabled={!editable} error={fieldErrors[key]} onChange={changeAmount}
          hint={!compensation[key] ? AVAILABILITY_HINT[payroll?.availability?.[key]] : undefined}
        />
      ))}
    </div>
  );

  return (
    <Page>
      <PageHeader
        title="Appointment Letters"
        subtitle="Prepare, review and issue Appointment Letters using approved templates."
        actions={<Button variant="primary" iconLeft={Plus} onClick={newLetter}>New letter</Button>}
      />
      {error && (
        <Alert tone="danger" title={error}>
          {otherProblems.length > 0 && (
            <ul className={styles.problemList}>
              {otherProblems.map((p, i) => <li key={`${p.field}-${i}`}>{p.message}</li>)}
            </ul>
          )}
        </Alert>
      )}
      {notice && <Alert tone="info">{notice}</Alert>}

      <Card title="Letters" subtitle="Open an existing letter or start a new one.">
        {rows.length === 0 && <p className={styles.muted}>No Appointment Letters yet.</p>}
        <div className={styles.letters}>
          {rows.map((row) => (
            <div key={row.id} className={styles.letterRow}>
              <div className={styles.letterMain}>
                <strong>{row.employee?.name}</strong> ({row.employee?.employee_code})
                <span className={styles.letterMeta}> · Version {row.version_number}</span>
                {row.quarantine_reason && <strong> · Quarantined — {row.quarantine_reason}</strong>}
              </div>
              <StatusPill status={row.status} label={STATUS_TEXT[row.status] || row.status} />
              <Button size="sm" onClick={() => run(() => loadDetail(row.id))}>Open</Button>
            </div>
          ))}
        </div>
      </Card>

      <div className={styles.workspace}>
        <div className={styles.column}>
          <Card title="Employee" subtitle="Details are taken from Employee Master when the draft is saved.">
            <FormField label="Employee" required>
              <Select options={employeeOptions} value={employeeId} isDisabled={!editable || !!current}
                placeholder="Search and select an employee" onChange={chooseEmployee} />
            </FormField>
            {contextState === "idle" && !snapshot && (
              <EmptyState compact icon={Users} title="No employee selected"
                text="Select an employee to load their Employee Master details." />
            )}
            {contextState === "loading" && <div className={styles.profile}><Skeleton lines={4} /></div>}
            {contextState === "error" && (
              <Alert tone="danger">Could not load the Employee Master details. Select the employee again.</Alert>
            )}
            {snapshot && contextState !== "loading" && <EmployeeProfileCard snapshot={snapshot} />}
            {missing.length > 0 && (
              <Alert tone="warning" title="Employee Master is missing required information">
                Update the employee record, then select the employee again:
                <ul className={styles.problemList}>{missing.map((m) => <li key={m.field}>{m.label}</li>)}</ul>
              </Alert>
            )}
            {openLetter && (
              <Alert tone="warning">
                This employee already has a letter in progress (version {openLetter.version_number},{" "}
                {STATUS_TEXT[openLetter.status] || openLetter.status}). Open it from the list above instead of creating another.
              </Alert>
            )}
          </Card>

          <Card
            title="Template"
            subtitle="Only approved templates can be used."
            actions={(
              <SegmentedControl
                size="sm" ariaLabel="PDF source" value={sourceType}
                options={[{ value: "TEMPLATE", label: "Approved template" }, { value: "UPLOAD", label: "Upload PDF" }]}
                onChange={(value) => { if (!current || current.status === "REJECTED") { setSourceType(value); touch(); } }}
              />
            )}
          >
            {isTemplate && needsStandard && (
              <div className={styles.standardTemplate}>
                <EmptyState
                  compact icon={FileText} title="Approve the standard Appointment Letter template"
                  text="Before letters can be generated, read the standard wording below. It shows sample values with your company's name and logo. Have it checked by your HR or legal team, then approve it. Your name is recorded as the approver."
                />
                {standard
                  ? <iframe title="Standard Appointment Letter preview" src={standard.url} className={styles.preview} />
                  : <Skeleton lines={4} />}
                <Button iconLeft={UserCheck} disabled={busy || !standard} onClick={approveStandard}>
                  Approve this template
                </Button>
              </div>
            )}
            {isTemplate && templates.length > 0 && (
              <div className={styles.templateGrid} role="radiogroup" aria-label="Approved template">
                {templates.map((t) => {
                  const selected = t.id === templateId;
                  return (
                    <button
                      key={t.id} type="button" role="radio" aria-checked={selected}
                      disabled={!editable && current?.status !== "REJECTED"}
                      className={`${styles.templateCard} ${selected ? styles.templateSelected : ""}`}
                      onClick={() => { setTemplateId(t.id); touch(); }}
                    >
                      <span className={styles.templateTop}><FileText size={16} aria-hidden="true" />{t.name}</span>
                      <span className={styles.templateMeta}>
                        Version {t.version_number} · <StatusPill status={t.status} />
                      </span>
                      <span className={styles.templateMeta}>
                        Approved by {t.approved_by}{t.approved_at ? ` on ${fmtDate(t.approved_at)}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {!isTemplate && <p className={styles.muted}>
              Upload a prepared PDF on the saved draft. It follows the same review and approval steps.
            </p>}
          </Card>

          {isTemplate && (
            <Card
              title="Compensation"
              subtitle="Monthly amounts from Payroll, frozen into the draft when saved. Gross and CTC are calculated from the amounts shown."
              actions={editable && employeeId && (
                <Button size="sm" iconLeft={RefreshCw} disabled={busy || payrollState === "loading"}
                  onClick={() => setConfirmRefresh(true)}>Refresh from payroll</Button>
              )}
            >
              {confirmRefresh && (
                <Alert tone="warning" title="Replace the current compensation values?">
                  Refreshing reloads the latest Payroll compensation and replaces all amounts currently shown, including unsaved edits.
                  <div className={styles.actions}>
                    <Button size="sm" variant="primary"
                      onClick={() => { fetchPayroll(employeeId, effectiveDate); touch(); }}>
                      Replace with Payroll values
                    </Button>
                    <Button size="sm" onClick={() => setConfirmRefresh(false)}>Keep current values</Button>
                  </div>
                </Alert>
              )}
              {editable && employeeId && (
                <FormField label="Compensation effective date" optional
                  help="Defaults to the date of joining. Payroll is read as at this date; use Refresh from payroll to apply a changed date.">
                  <TextInput type="date" value={effectiveDate} disabled={busy || payrollState === "loading"}
                    onChange={(event) => setEffectiveDate(event.target.value)} />
                </FormField>
              )}
              <PayrollBanner state={payrollState} payroll={payroll} saved={savedReference}
                source={compensationSource} edited={compEdited} disabled={busy}
                onConfirmProfile={(profileId) => { fetchPayroll(employeeId, effectiveDate, profileId); touch(); }} />
              <div className={styles.groupGrid}>
                {amountGroup("Earnings", EARNINGS)}
                <div className={styles.stack}>
                  {amountGroup("Employer contributions (part of CTC)", EMPLOYER)}
                  {amountGroup("Employee deductions (not part of CTC)", DEDUCTIONS)}
                </div>
              </div>
              <div className={styles.summary}>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Gross salary (monthly)</p>
                  <p className={styles.summaryValue}>
                    {totals.ready ? money(totals.gross) : <span className={styles.pending}>Not calculated yet</span>}
                  </p>
                  {totals.ready && <p className={styles.summarySub}>{money(totals.gross * 12)} per year</p>}
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>CTC (monthly)</p>
                  <p className={styles.summaryValue}>
                    {totals.ready ? money(totals.ctc) : <span className={styles.pending}>Not calculated yet</span>}
                  </p>
                </div>
                <div className={`${styles.summaryCard} ${styles.summaryPrimary}`}>
                  <p className={styles.summaryLabel}>Annual CTC</p>
                  <p className={styles.summaryValue}>
                    {totals.ready ? money(totals.ctc * 12) : <span className={styles.pending}>Not calculated yet</span>}
                  </p>
                </div>
              </div>
              <div className={styles.groupGrid}>
                <FormField label="Currency" error={fieldErrors.currency}>
                  <TextInput value={compensation.currency || ""} disabled={!editable} maxLength={3}
                    onChange={(event) => changeAmount("currency", event.target.value)} />
                </FormField>
              </div>
              {context?.ctc_policy && <p className={styles.policy}>{context.ctc_policy}</p>}
            </Card>
          )}

          {isTemplate && (
            <Card title="Employment terms" subtitle="Dates, periods and signatory printed on the letter.">
              <h4 className={styles.sectionLabel}>Dates</h4>
              <FormGrid>
                {termField("issue_date", "Issue date", { type: "date", required: true })}
                <FormField label="Date of joining" help="From Employee Master">
                  <div className={styles.readValue}>
                    {fmtDate(snapshot?.joining_date) || <NotAvailable />}
                  </div>
                </FormField>
              </FormGrid>
              <h4 className={styles.sectionLabel}>Probation, notice and hours</h4>
              <FormGrid>
                {termField("probation_period", "Probation period", { optional: true, placeholder: "e.g. 6 months" })}
                {termField("notice_period", "Notice period", { optional: true, placeholder: "e.g. 60 days" })}
                <FullRow>{termField("working_hours", "Working hours", { optional: true })}</FullRow>
              </FormGrid>
              <h4 className={styles.sectionLabel}>Authorized signatory</h4>
              <FormGrid>
                {termField("authorized_signatory_name", "Name", { required: true })}
                {termField("authorized_signatory_title", "Title", { required: true })}
              </FormGrid>
              <h4 className={styles.sectionLabel}>Additional conditions</h4>
              <FormField label="Additional conditions (optional)" optional error={fieldErrors.other_conditions}>
                <Textarea rows={4} maxLength={10000} value={terms.other_conditions || ""} disabled={!editable}
                  placeholder="Only exceptional, employee-specific conditions. The standard company clauses are added automatically and cannot be edited here."
                  onChange={(event) => changeTerm("other_conditions", event.target.value)} />
              </FormField>
            </Card>
          )}
        </div>

        <div className={styles.column}>
          <Card title={current ? `Version ${current.version_number}` : "New draft"}
            actions={current && <StatusPill status={current.status} label={STATUS_TEXT[current.status] || current.status} />}>
            {current && (
              <dl className={styles.meta}>
                <dt>Last updated</dt><dd>{fmtDateTime(current.updated_at) || "—"}</dd>
                <dt>Created by</dt><dd>{current.created_by || "—"}</dd>
                {current.template_version_number && (<><dt>Template</dt><dd>Version {current.template_version_number}</dd></>)}
                {current.has_pdf && (<><dt>PDF</dt><dd>{current.pdf_filename || "Generated"} ({current.pdf_size_bytes || "unknown"} bytes)</dd></>)}
              </dl>
            )}
            {current?.quarantine_reason && <Alert tone="danger">
              Quarantined: {current.quarantine_reason} Original files and history are preserved.
              Pending or already approved records require authorized investigation; only rejected versions can be corrected.
            </Alert>}
            <div className={styles.actions}>
              {editable && (
                <Button variant="primary" iconLeft={Save} disabled={!canSave} onClick={save}>
                  {current ? "Save draft" : "Save Draft"}
                </Button>
              )}
              {current?.status === "DRAFT" && isTemplate && (
                <Button iconLeft={FileText} disabled={busy || dirty} onClick={generate}>Generate PDF</Button>
              )}
              {current?.status === "DRAFT" && (
                <Button iconLeft={Eye} disabled={busy || dirty || !current.has_pdf} onClick={showPdf}>Preview PDF</Button>
              )}
              {current && current.status !== "DRAFT" && current.has_pdf && (
                <Button iconLeft={Eye} disabled={busy} onClick={showPdf}>View PDF</Button>
              )}
              {current?.status === "REJECTED" && (
                <Button disabled={busy || !employeeId || (isTemplate && !templateId)} onClick={() => run(async () => {
                  const result = await appointmentLetterApi.correction(current.id, payload());
                  await load(); await loadDetail(result.id);
                })}>Create correction draft</Button>
              )}
            </div>
            {current?.status === "DRAFT" && !isTemplate && (
              <FormField label="Prepared PDF (maximum 10 MiB)">
                <input type="file" accept="application/pdf,.pdf" disabled={busy}
                  onChange={(event) => { setUploadFile(event.target.files[0] || null); setPreview(null); }} />
              </FormField>
            )}
            {current?.status === "DRAFT" && !isTemplate && (
              <Button disabled={busy || dirty || !uploadFile} onClick={upload}>Upload PDF</Button>
            )}
            {dirty && editable && current && <p className={styles.muted}>Unsaved changes — save the draft to generate a new PDF.</p>}
          </Card>

          {current?.status === "DRAFT" && (
            <Card title="Submit for approval" subtitle="The reporting manager is the default approver.">
              <FormField label="Approver" required>
                <Select options={approverOptions} value={managerId} onChange={setManagerId}
                  placeholder="Select an approver" />
              </FormField>
              {!reportingManagerId && (
                <p className={styles.muted}>
                  No reporting manager is set in Employee Master; choosing an approver requires a reason.
                </p>
              )}
              {needsReason && (
                <FormField label="Reason for choosing an approver other than the reporting manager" required>
                  <Textarea rows={2} value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} />
                </FormField>
              )}
              <Button variant="primary" iconLeft={Send}
                disabled={busy || !preview?.token || !managerId || dirty || (needsReason && overrideReason.trim().length < 10)}
                onClick={submit}>Submit to Manager</Button>
              {!preview?.token && <p className={styles.muted}>Preview the PDF to enable submission.</p>}
            </Card>
          )}

          {current?.status === "PENDING_HR" && (
            <Card title="HR decision">
              <FormField label="HR comment (required for rejection)">
                <Textarea rows={2} value={comment} onChange={(event) => setComment(event.target.value)} />
              </FormField>
              <div className={styles.actions}>
                <Button variant="primary" disabled={busy}
                  onClick={() => refreshAfter(() => appointmentLetterApi.decideHr(current.id, { approve: true, comment }))}>Approve</Button>
                <Button variant="danger" disabled={busy || !comment.trim()}
                  onClick={() => refreshAfter(() => appointmentLetterApi.decideHr(current.id, { approve: false, comment }))}>Reject</Button>
              </div>
            </Card>
          )}
          {current?.status === "APPROVED" && (
            <Card title="Publish" subtitle="Publishing makes the letter visible to the employee.">
              <Button variant="primary" disabled={busy}
                onClick={() => refreshAfter(() => appointmentLetterApi.publish(current.id))}>Publish</Button>
            </Card>
          )}

          {current?.status === "PUBLISHED" && emailDelivery && (
            <Card title="Email delivery" subtitle="The published PDF is emailed to the employee's personal email address.">
              <p>
                <Badge tone={EMAIL_TONE[emailDelivery.status] || "neutral"} size="sm">
                  {EMAIL_TEXT[emailDelivery.status] || "Unknown"}
                </Badge>
                {emailDelivery.to_address && <span> {emailDelivery.to_address}</span>}
              </p>
              {emailDelivery.sent_at && <p className={styles.muted}>Sent {fmtDateTime(emailDelivery.sent_at)}</p>}
              {emailDelivery.reason && <p className={styles.muted}>{emailDelivery.reason}</p>}
              {emailDelivery.can_retry && (
                <Button size="sm" disabled={busy}
                  onClick={() => run(async () => { setEmailDelivery(await appointmentLetterApi.retryEmail(current.id)); })}>
                  Retry email
                </Button>
              )}
            </Card>
          )}

          <Card
            title="Document preview"
            subtitle={selectedTemplate ? `${selectedTemplate.name} · v${selectedTemplate.version_number}` : undefined}
            actions={editable && isTemplate && templateId && employeeId && (
              <Button size="sm" iconLeft={Eye} disabled={busy} onClick={previewUnsaved}>Preview current values</Button>
            )}
          >
            {preview
              ? <iframe title="Appointment Letter PDF" src={preview.url} className={styles.preview} />
              : (
                <EmptyState compact icon={FileText} title="No preview yet"
                  text="Save the draft, generate the PDF and choose Preview PDF to see the actual letter." />
              )}
          </Card>

          {(current?.versions?.length > 1 || current?.events?.length > 0) && (
            <Card title="History">
              {current.versions?.length > 1 && (
                <p className={styles.muted}>
                  {current.versions.map((v) => `Version ${v.version_number}: ${STATUS_TEXT[v.status] || v.status}`).join(" · ")}
                </p>
              )}
              <ul className={styles.history}>
                {(current.events || []).map((event, index) => (
                  <li key={`${event.action}-${index}`}>
                    <span className={styles.historyAction}>{event.action}</span> — {event.actor || "Unknown"}
                    {event.comment ? ` — ${event.comment}` : ""}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
};

export default AppointmentLettersPage;
