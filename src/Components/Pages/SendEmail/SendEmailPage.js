// Send Email: an HR announcement to many employees from a mailbox HR picks, or
// a one-to-one message from the mailbox set in Settings > Email.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Settings } from "lucide-react";
import {
  Alert, Button, Card, FormField, Modal, Page, PageHeader, RadioGroup, SegmentedControl, Select, Skeleton, TextInput,
  Textarea, useToast,
} from "../../../ui";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import { apiGet } from "../../../services/apiClient";
import { emailApiService } from "../../../services/emailApiService";
import styles from "./SendEmailPage.module.css";

const MAIN = "main";
const AUDIENCES = [
  { value: "ALL", label: "All active employees" },
  { value: "DEPARTMENT", label: "Active employees of a department" },
  { value: "LOCATION", label: "Active employees of a location" },
  { value: "EMPLOYEES", label: "Chosen employees" },
];
const EMPTY = { audience: "ALL", departmentId: null, locationId: null, employeeIds: [], employeeId: null, senderKey: MAIN, subject: "", body: "" };

const senderLabel = (s) => (s ? (s.name ? `${s.name} <${s.address}>` : s.address) : "");
const fullName = (e) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(" ");

const SendEmailPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [options, setOptions] = useState(null);
  const [lookups, setLookups] = useState({ employees: [], departments: [], locations: [] });
  const [error, setError] = useState("");
  const [kind, setKind] = useState("ANNOUNCEMENT");
  const [form, setForm] = useState(EMPTY);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [compose, employees, departments, locations] = await Promise.all([
        emailApiService.composeOptions(), apiGet("/employees"), apiGet("/departments"), apiGet("/work-locations"),
      ]);
      setOptions(compose);
      setLookups({ employees, departments, locations });
    } catch (err) {
      setError(err.message || "Could not load the page.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const employeeOptions = useMemo(
    () => lookups.employees.map((e) => ({
      value: e.id,
      label: `${fullName(e)} (${e.employee_code})${e.status !== "Active" ? ` · ${e.status}` : ""}${e.work_email || e.personal_email ? "" : " · no email"}`,
    })),
    [lookups.employees]
  );
  const senderOptions = (options?.senders || []).map((s) => ({ value: s.id ?? MAIN, label: senderLabel(s) }));
  const departmentOptions = lookups.departments.map((d) => ({ value: d.id, label: d.name }));
  const locationOptions = lookups.locations.map((l) => ({ value: l.id, label: l.name }));

  const payload = (dryRun) => {
    const direct = kind === "DIRECT";
    return {
      kind,
      audience: direct ? "EMPLOYEES" : form.audience,
      department_id: !direct && form.audience === "DEPARTMENT" ? form.departmentId : null,
      work_location_id: !direct && form.audience === "LOCATION" ? form.locationId : null,
      employee_ids: direct ? (form.employeeId ? [form.employeeId] : []) : form.audience === "EMPLOYEES" ? form.employeeIds : [],
      sender_id: direct || form.senderKey === MAIN ? null : form.senderKey,
      subject: form.subject.trim(),
      body: form.body.trim(),
      dry_run: dryRun,
    };
  };

  const recipientsChosen = kind === "DIRECT" ? Boolean(form.employeeId)
    : form.audience === "ALL" || (form.audience === "DEPARTMENT" && form.departmentId)
      || (form.audience === "LOCATION" && form.locationId) || (form.audience === "EMPLOYEES" && form.employeeIds.length > 0);
  const ready = options?.email_enabled && recipientsChosen && form.subject.trim() && form.body.trim();

  const check = async () => {
    setBusy(true);
    try {
      setPreview(await emailApiService.send(payload(true)));
    } catch (err) {
      toast.error(err.message || "Could not check the recipients.");
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setBusy(true);
    try {
      const result = await emailApiService.send(payload(false));
      setPreview(null);
      setForm(EMPTY);
      toast.success(`${result.queued} email${result.queued === 1 ? "" : "s"} queued from ${result.sender.address}. They go out within a few minutes.`, "Sent");
    } catch (err) {
      toast.error(err.message || "Could not send the email.", "Not sent");
    } finally {
      setBusy(false);
    }
  };

  if (!options) {
    return (
      <Page>
        {error ? (
          <Alert tone="danger" title="Send Email could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>
        ) : (
          <Card><Skeleton lines={6} /></Card>
        )}
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        subtitle="Email employees from your company's mailboxes. Sent emails are listed in Settings > Email > Sent emails."
        actions={
          <SegmentedControl size="sm" value={kind} onChange={(v) => { setKind(v); setPreview(null); }} ariaLabel="Email type"
            options={[{ value: "ANNOUNCEMENT", label: "Announcement" }, { value: "DIRECT", label: "One-to-one message" }]} />
        }
      />
      {!options.email_enabled && (
        <Alert tone="warning" title="Email is switched off"
          action={<Button size="sm" iconLeft={Settings} onClick={() => navigate("/app/settings/notifications/email")}>Email settings</Button>}>
          Turn on Send emails in Settings &gt; Email before sending.
        </Alert>
      )}

      <Card title={kind === "DIRECT" ? "One-to-one message" : "Announcement"}
        subtitle={kind === "DIRECT" ? "To a single employee, from the mailbox set for one-to-one messages"
          : "To many employees, from the mailbox you choose"}>
        <FormGrid>
          {kind === "DIRECT" ? (
            <>
              <FormField label="From" help="Change it in Settings > Email > Sender mailboxes.">
                <TextInput value={senderLabel(options.direct_sender)} readOnly />
              </FormField>
              <FormField label="To" required>
                <Select options={employeeOptions} value={form.employeeId} isClearable placeholder="Search employees"
                  onChange={(v) => set("employeeId", v)} />
              </FormField>
            </>
          ) : (
            <>
              <FormField label="From" required>
                <Select options={senderOptions} value={form.senderKey} isSearchable={false}
                  onChange={(v) => set("senderKey", v ?? MAIN)} />
              </FormField>
              <FullRow>
                <FormField label="To" required>
                  <RadioGroup name="audience" options={AUDIENCES} value={form.audience} onChange={(v) => set("audience", v)} />
                </FormField>
              </FullRow>
              {form.audience === "DEPARTMENT" && (
                <FormField label="Department" required>
                  <Select options={departmentOptions} value={form.departmentId} onChange={(v) => set("departmentId", v)} />
                </FormField>
              )}
              {form.audience === "LOCATION" && (
                <FormField label="Location" required>
                  <Select options={locationOptions} value={form.locationId} onChange={(v) => set("locationId", v)} />
                </FormField>
              )}
              {form.audience === "EMPLOYEES" && (
                <FullRow>
                  <FormField label="Employees" required>
                    <Select isMulti options={employeeOptions} value={form.employeeIds} placeholder="Search employees"
                      onChange={(v) => set("employeeIds", v || [])} />
                  </FormField>
                </FullRow>
              )}
            </>
          )}
          <FullRow>
            <FormField label="Subject" required>
              <TextInput value={form.subject} maxLength={200} onChange={(e) => set("subject", e.target.value)} />
            </FormField>
          </FullRow>
          <FullRow>
            <FormField label="Message" required help={'Each email starts with "Dear <first name>," and uses your company\'s email layout.'}>
              <Textarea rows={10} value={form.body} maxLength={10000} onChange={(e) => set("body", e.target.value)} />
            </FormField>
          </FullRow>
        </FormGrid>
        <div className={styles.actions}>
          <Button variant="primary" iconLeft={Send} loading={busy && !preview} disabled={!ready} onClick={check}>Review and send</Button>
        </div>
      </Card>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        size="sm"
        title={kind === "DIRECT" ? "Send this message?" : "Send this announcement?"}
        footer={
          <>
            <Button onClick={() => setPreview(null)}>Cancel</Button>
            <Button variant="primary" iconLeft={Send} loading={busy} disabled={!preview?.recipients} onClick={send}>
              Send to {preview?.recipients ?? 0}
            </Button>
          </>
        }
      >
        {preview && (
          <>
            <p>From {senderLabel(preview.sender)} to {preview.recipients} employee{preview.recipients === 1 ? "" : "s"}.</p>
            {preview.without_email_count > 0 && (
              <Alert tone="warning" title={`${preview.without_email_count} without an email address will be skipped`}>
                {preview.without_email.map((p) => `${p.employee_name} (${p.employee_code})`).join(", ")}
                {preview.without_email_count > preview.without_email.length ? " and more." : ""}
              </Alert>
            )}
          </>
        )}
      </Modal>
    </Page>
  );
};

export default SendEmailPage;
