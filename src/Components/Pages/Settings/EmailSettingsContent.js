// Settings > Email: Microsoft 365 / Outlook SMTP, which events send email, a
// test email, and the outbox (recent emails, failures, retry).
import React, { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, RotateCcw, Send } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, Modal, Page, PageHeader, SegmentedControl, Select, Skeleton,
  StatusPill, TextInput, TimeInput, Toggle, Toolbar, SearchInput, formatDate, formatTime, humanize, useToast,
} from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { emailApiService } from "../../../services/emailApiService";
import SenderMailboxes from "./SenderMailboxes";
import styles from "./PayrollSettings.module.css";
import emailStyles from "./EmailSettings.module.css";

const SECURITY_OPTIONS = [
  { value: "STARTTLS", label: "STARTTLS (port 587, Microsoft 365)" },
  { value: "SSL", label: "SSL / TLS (port 465)" },
  { value: "NONE", label: "None (internal relay only)" },
];
const EVENTS = [
  { key: "notify_request_submitted", label: "Request submitted", description: "Email the approver (manager or HR) when leave, permission, WFH or a missed punch is submitted." },
  { key: "notify_request_decided", label: "Request decided", description: "Email the employee when their request is approved, rejected or recorded by HR." },
  { key: "payslip_on_release", label: "Payslip released", description: "Email every employee their password-protected payslip when a run is released." },
  { key: "manager_daily_reminder", label: "Manager daily reminder", description: "Each morning, remind managers of requests waiting for them. Skipped when nothing is pending." },
  { key: "hr_daily_summary", label: "HR daily summary", description: "Each morning, send HR users a count of requests and flagged punches waiting for HR." },
];
const FIELDS = [
  "enabled", "host", "port", "security", "username", "from_address", "from_name", "reply_to",
  "notify_request_submitted", "notify_request_decided", "payslip_on_release", "manager_daily_reminder",
  "reminder_time", "hr_daily_summary",
];
const TEXT_FIELDS = ["host", "username", "from_address", "from_name", "reply_to"];
const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "QUEUED", label: "Queued" },
  { value: "SENT", label: "Sent" },
  { value: "FAILED", label: "Failed" },
];
const PAGE_SIZE = 25;

const toForm = (data) => ({
  ...Object.fromEntries(FIELDS.map((k) => [k, TEXT_FIELDS.includes(k) ? data[k] ?? "" : data[k]])),
  port: String(data.port ?? ""),
  password: "",
});
const same = (a, b) => FIELDS.every((k) => String(a[k] ?? "") === String(b[k] ?? "")) && !a.password;
const when = (value) => (value ? `${formatDate(value)} ${formatTime(value)}` : "-");

const SettingsTab = () => {
  const toast = useToast();
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [clearPassword, setClearPassword] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await emailApiService.getSettings();
      setSaved(data);
      setForm(toForm(data));
    } catch (err) {
      setError(err.message || "Could not load the email settings.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = form && saved && (!same(form, toForm(saved)) || clearPassword);

  const save = async () => {
    const port = Number(form.port);
    if (!form.host.trim() || !Number.isInteger(port) || port < 1 || port > 65535) {
      toast.error("Enter the SMTP server and a port between 1 and 65535.", "Not saved");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, port };
      if (clearPassword) payload.password = "";
      else if (!form.password) delete payload.password;
      const data = await emailApiService.updateSettings(payload);
      setSaved(data);
      setForm(toForm(data));
      setClearPassword(false);
      toast.success("Email settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the email settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      setTestResult(await emailApiService.sendTest(testTo.trim()));
    } catch (err) {
      setTestResult({ ok: false, message: err.message || "The test email could not be sent." });
    } finally {
      setTesting(false);
    }
  };

  if (!form) {
    return error ? (
      <Alert tone="danger" title="Email settings could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
        {error}
      </Alert>
    ) : (
      <>
        <Card><Skeleton lines={5} /></Card>
        <Card><Skeleton lines={3} /></Card>
      </>
    );
  }

  return (
    <>
      <Alert tone="info" title="Microsoft 365 / Outlook">
        Use smtp.office365.com, port 587 with STARTTLS. SMTP AUTH must be enabled for the sending mailbox in the
        Microsoft 365 admin center (Users &gt; Active users &gt; the mailbox &gt; Mail &gt; Manage email apps &gt;
        Authenticated SMTP). Use the mailbox address as the username and as the from address. If the mailbox has
        multi-factor authentication, use an app password.
      </Alert>

      <Card title="Sending" subtitle="Emails are queued and sent in the background, about one batch a minute">
        <FormGrid>
          <FullRow>
            <Toggle checked={Boolean(form.enabled)} onChange={(v) => set("enabled", v)} label="Send emails"
              description="When off, nothing is emailed; notifications still appear in the app." />
          </FullRow>
          <FormField label="SMTP server" required>
            <TextInput value={form.host} maxLength={200} onChange={(e) => set("host", e.target.value)} />
          </FormField>
          <FormField label="Port" required>
            <TextInput inputMode="numeric" value={form.port} onChange={(e) => set("port", e.target.value.replace(/\D/g, ""))} />
          </FormField>
          <FormField label="Security">
            <Select options={SECURITY_OPTIONS} value={form.security} isSearchable={false} onChange={(v) => set("security", v || "STARTTLS")} />
          </FormField>
          <FormField label="Username" help="The full mailbox address, e.g. hrms@yourcompany.com">
            <TextInput value={form.username} maxLength={255} autoComplete="off" onChange={(e) => set("username", e.target.value)} />
          </FormField>
          <FormField
            label="Password"
            help={saved.has_password && !clearPassword ? "A password is saved. Leave blank to keep it." : "Stored encrypted; never shown again."}
          >
            <TextInput type="password" value={form.password} autoComplete="new-password" disabled={clearPassword}
              placeholder={saved.has_password ? "Saved" : ""} onChange={(e) => set("password", e.target.value)} />
          </FormField>
          {saved.has_password && (
            <FormField label="Saved password">
              <Toggle checked={clearPassword} onChange={setClearPassword} label="Remove the saved password" size="sm" />
            </FormField>
          )}
          <FormField label="From address" help="Usually the same mailbox as the username.">
            <TextInput type="email" value={form.from_address} maxLength={255} onChange={(e) => set("from_address", e.target.value)} />
          </FormField>
          <FormField label="From name" optional>
            <TextInput value={form.from_name} maxLength={150} onChange={(e) => set("from_name", e.target.value)} />
          </FormField>
          <FormField label="Reply-to" optional help="Where employee replies should go, e.g. the HR team mailbox.">
            <TextInput type="email" value={form.reply_to} maxLength={255} onChange={(e) => set("reply_to", e.target.value)} />
          </FormField>
        </FormGrid>
        <div className={emailStyles.testRow}>
          <Button iconLeft={Send} onClick={() => { setTestResult(null); setTestOpen(true); }} disabled={dirty}>
            Send test email
          </Button>
          {dirty && <span className={styles.hint}>Save your changes before sending a test.</span>}
        </div>
      </Card>

      <Card title="Events that send email" subtitle={`Links in emails open ${saved.app_base_url}`}>
        <div className={styles.toggles}>
          {EVENTS.map((event) => (
            <Toggle key={event.key} checked={Boolean(form[event.key])} onChange={(v) => set(event.key, v)}
              label={event.label} description={event.description} />
          ))}
        </div>
        <FormGrid className={emailStyles.timeRow}>
          <FormField label="Daily reminder and summary time" help="Server time. Sent once a day, within 3 hours of this time.">
            <TimeInput value={form.reminder_time} onChange={(e) => set("reminder_time", e.target.value)} />
          </FormField>
        </FormGrid>
      </Card>

      <SenderMailboxes disabled={dirty || !(saved.from_address || saved.username)} />

      <StickyActions start={dirty ? "You have unsaved changes." : "All changes saved."}>
        <Button onClick={() => { setForm(toForm(saved)); setClearPassword(false); }} disabled={!dirty || saving}>Discard changes</Button>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save email settings</Button>
      </StickyActions>

      <Modal
        open={testOpen}
        onClose={() => setTestOpen(false)}
        size="sm"
        title="Send a test email"
        subtitle="Uses the saved settings, even while sending is switched off"
        footer={
          <>
            <Button onClick={() => setTestOpen(false)}>Close</Button>
            <Button variant="primary" iconLeft={Send} loading={testing} disabled={!testTo.trim()} onClick={sendTest}>Send</Button>
          </>
        }
      >
        <FormField label="Send to">
          <TextInput data-autofocus type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@yourcompany.com" />
        </FormField>
        {testResult && (
          <Alert tone={testResult.ok ? "success" : "danger"} title={testResult.ok ? "Sent" : "Not sent"} className={emailStyles.testResult}>
            {testResult.message}
          </Alert>
        )}
      </Modal>
    </>
  );
};

const OutboxTab = () => {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await emailApiService.listMessages({ status, search, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }));
    } catch (err) {
      setError(err.message || "Could not load the emails.");
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const retry = async (row) => {
    setBusyId(row.id);
    try {
      await emailApiService.retryMessage(row.id);
      toast.success("The email will be sent again within a minute.");
      load();
    } catch (err) {
      toast.error(err.message || "Could not retry the email.");
    } finally {
      setBusyId(null);
    }
  };

  const retryAll = async () => {
    setBusyId("all");
    try {
      const result = await emailApiService.retryFailed();
      toast.success(`${result.retried} failed email${result.retried === 1 ? "" : "s"} queued again.`);
      load();
    } catch (err) {
      toast.error(err.message || "Could not retry the failed emails.");
    } finally {
      setBusyId(null);
    }
  };

  const counts = data?.counts || {};
  const columns = [
    { key: "created_at", header: "Queued", render: (row) => when(row.created_at), minWidth: 150 },
    { key: "to_address", header: "To", minWidth: 180 },
    {
      key: "subject", header: "Subject", minWidth: 240,
      render: (row) => (
        <div className={emailStyles.subject}>
          <span>{row.subject}</span>
          {row.category && <span className={emailStyles.meta}>{humanize(row.category)}{row.has_attachment ? " · PDF attached" : ""}</span>}
          {row.sender_address && <span className={emailStyles.meta}>From {row.sender_address}</span>}
          {row.last_error && <span className={emailStyles.error}>{row.last_error}</span>}
        </div>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} size="sm" /> },
    { key: "attempts", header: "Tries", align: "right" },
    { key: "sent_at", header: "Sent", render: (row) => when(row.sent_at), minWidth: 150 },
  ];

  return (
    <Card padding="none">
      <Toolbar
        inset
        actions={
          <>
            <Button size="sm" iconLeft={RefreshCw} onClick={load}>Refresh</Button>
            {counts.FAILED > 0 && (
              <Button size="sm" variant="soft" iconLeft={RotateCcw} loading={busyId === "all"} onClick={retryAll}>
                Retry all failed ({counts.FAILED})
              </Button>
            )}
          </>
        }
      >
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search address or subject" width={240} />
        <SegmentedControl size="sm" value={status} onChange={(v) => { setStatus(v); setPage(1); }} ariaLabel="Status"
          options={STATUS_OPTIONS.map((o) => ({ ...o, label: o.value ? `${o.label} (${counts[o.value] ?? 0})` : o.label }))} />
      </Toolbar>
      {error && <Alert tone="danger" title="Emails could not be loaded">{error}</Alert>}
      <DataTable
        columns={columns}
        rows={data?.items || []}
        loading={loading && !data}
        rowActions={(row) =>
          row.status === "FAILED" ? (
            <Button size="sm" variant="ghost" iconLeft={RotateCcw} loading={busyId === row.id} onClick={() => retry(row)}>Retry</Button>
          ) : null
        }
        emptyState={{ icon: Mail, title: "No emails yet", text: "Emails appear here once they are queued." }}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.total || 0, onPageChange: setPage }}
      />
    </Card>
  );
};

const EmailSettingsContent = () => {
  const [tab, setTab] = useState("settings");
  return (
    <Page>
      <PageHeader
        subtitle="Send notifications, reminders and payslips from your Microsoft 365 / Outlook mailbox."
        actions={
          <SegmentedControl size="sm" value={tab} onChange={setTab} ariaLabel="Email section"
            options={[{ value: "settings", label: "Settings" }, { value: "outbox", label: "Sent emails" }]} />
        }
      >
        {tab === "outbox" && <Badge tone="neutral">Failed emails are tried 3 times, then wait here for a retry.</Badge>}
      </PageHeader>
      {tab === "settings" ? <SettingsTab /> : <OutboxTab />}
    </Page>
  );
};

export default EmailSettingsContent;
