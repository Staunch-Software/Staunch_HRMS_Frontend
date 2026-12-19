// Settings > Integrations: this company's own ICICI bank API, Matrix COSEC
// attendance and Microsoft 365 email sign-in. Secrets are write-only: the
// page only shows whether one is saved.
import React, { useCallback, useEffect, useState } from "react";
import { Copy, Download, KeyRound, Link2, PlugZap } from "lucide-react";
import {
  Alert, Badge, Button, Card, FormField, KeyValue, Modal, NumberInput, Page, PageHeader, SegmentedControl,
  Skeleton, Textarea, TextInput, Toggle, useToast,
} from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { integrationsApiService } from "../../../services/integrationsApiService";
import styles from "./Integrations.module.css";

const BANK_TEXT = ["corp_id", "user_id", "aggr_id", "aggr_name", "urn", "base_url", "callback_allowed_ips"];
const ATTENDANCE_TEXT = ["base_url", "username"];
const OUTLOOK_TEXT = ["directory_id", "client_id"];

const pick = (data, keys) => Object.fromEntries(keys.map((k) => [k, data?.[k] ?? ""]));
const changed = (a, b, keys) => keys.some((k) => String(a[k] ?? "") !== String(b[k] ?? ""));

const SavedSecret = ({ saved, clear, onClear, children }) => (
  <>
    {children}
    {saved && (
      <Toggle checked={clear} onChange={onClear} label="Remove the saved value" size="sm" />
    )}
  </>
);

const secretPayload = (value, clear) => (clear ? "" : value ? value : null);

const ServerDefaultNote = ({ active, what }) =>
  active ? (
    <Alert tone="info" title="Using the server's settings">
      While this is switched off, {what} uses the settings configured on the server by Staunch. Switch it on to use
      your own.
    </Alert>
  ) : null;

const useSection = (initial, textKeys) => {
  const [form, setForm] = useState(() => ({ ...pick(initial, textKeys), enabled: Boolean(initial.enabled) }));
  const reset = (data) => setForm({ ...pick(data, textKeys), enabled: Boolean(data.enabled) });
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  return [form, set, reset];
};

const BankSection = ({ data, serverDefault, callbackHint, onSaved }) => {
  const toast = useToast();
  const [form, set, reset] = useSection(data, BANK_TEXT);
  const [encryption, setEncryption] = useState(Boolean(data.encryption_enabled));
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [certificate, setCertificate] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [generated, setGenerated] = useState(null);
  const [callbackUrl, setCallbackUrl] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);

  const dirty = changed(form, { ...pick(data, BANK_TEXT), enabled: data.enabled }, [...BANK_TEXT, "enabled"])
    || encryption !== Boolean(data.encryption_enabled) || apiKey || clearKey || certificate;

  const save = async () => {
    setSaving(true);
    try {
      const saved = await integrationsApiService.updateBank({
        ...form, encryption_enabled: encryption, api_key: secretPayload(apiKey, clearKey),
        bank_certificate: certificate ? certificate : null,
      });
      onSaved("bank", saved);
      reset(saved);
      setApiKey("");
      setClearKey(false);
      setCertificate("");
      toast.success("ICICI settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the ICICI settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const readCertificate = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result);
      const text = new TextDecoder().decode(bytes);
      if (text.includes("-----BEGIN")) setCertificate(text);
      else setCertificate(btoa(String.fromCharCode(...bytes)));
    };
    reader.readAsArrayBuffer(file);
  };

  const generate = async (replace) => {
    setBusy("keys");
    setConfirmReplace(false);
    try {
      const result = await integrationsApiService.generateBankKeys({ replace });
      setGenerated(result);
      const fresh = await integrationsApiService.get();
      onSaved("bank", fresh.bank);
    } catch (err) {
      if (err.status === 409) setConfirmReplace(true);
      else toast.error(err.message || "Could not create the key pair.", "Not created");
    } finally {
      setBusy("");
    }
  };

  const issueCallback = async () => {
    setBusy("callback");
    try {
      const result = await integrationsApiService.newCallbackToken();
      setCallbackUrl(result.callback_url);
      const fresh = await integrationsApiService.get();
      onSaved("bank", fresh.bank);
    } catch (err) {
      toast.error(err.message || "Could not create the callback URL.", "Not created");
    } finally {
      setBusy("");
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("Copy it by selecting the text instead.", "Could not copy");
    }
  };

  return (
    <>
      <ServerDefaultNote active={serverDefault && !data.enabled} what="salary payment through ICICI" />
      <Card title="ICICI Composite Pay" subtitle="Credentials from your ICICI relationship manager">
        <FormGrid>
          <FullRow>
            <Toggle checked={form.enabled} onChange={(v) => set("enabled", v)} label="Use these ICICI settings"
              description="Salary batches are submitted to ICICI with these credentials." />
          </FullRow>
          <FormField label="Corporate ID" required>
            <TextInput value={form.corp_id} maxLength={100} onChange={(e) => set("corp_id", e.target.value)} />
          </FormField>
          <FormField label="User ID" required>
            <TextInput value={form.user_id} maxLength={100} onChange={(e) => set("user_id", e.target.value)} />
          </FormField>
          <FormField label="Aggregator ID" required>
            <TextInput value={form.aggr_id} maxLength={100} onChange={(e) => set("aggr_id", e.target.value)} />
          </FormField>
          <FormField label="Aggregator name" required>
            <TextInput value={form.aggr_name} maxLength={200} onChange={(e) => set("aggr_name", e.target.value)} />
          </FormField>
          <FormField label="URN" required>
            <TextInput value={form.urn} maxLength={200} onChange={(e) => set("urn", e.target.value)} />
          </FormField>
          <FormField label="API key" required
            help={data.has_api_key && !clearKey ? "An API key is saved. Leave blank to keep it." : "Stored encrypted; never shown again."}>
            <SavedSecret saved={data.has_api_key} clear={clearKey} onClear={setClearKey}>
              <TextInput type="password" autoComplete="new-password" value={apiKey} disabled={clearKey}
                placeholder={data.has_api_key ? "Saved" : ""} onChange={(e) => setApiKey(e.target.value)} />
            </SavedSecret>
          </FormField>
          <FormField label="ICICI address" optional help="Leave blank for the UAT sandbox. Must be an icicibank.com address.">
            <TextInput value={form.base_url} maxLength={300} placeholder="https://apibankingonesandbox.icicibank.com"
              onChange={(e) => set("base_url", e.target.value)} />
          </FormField>
          <FormField label="ICICI callback IPs" optional help="Comma-separated. Blank accepts callbacks from any address.">
            <TextInput value={form.callback_allowed_ips} maxLength={500} onChange={(e) => set("callback_allowed_ips", e.target.value)} />
          </FormField>
          <FullRow>
            <Toggle checked={encryption} onChange={setEncryption} label="Encrypt requests (RSA + AES)"
              description="Needs ICICI's certificate and your key pair below." />
          </FullRow>
        </FormGrid>
      </Card>

      <Card title="Certificates" subtitle="Exchanged with ICICI once, during onboarding">
        <FormGrid>
          <FormField label="ICICI's certificate" help="The .cer file ICICI sends you.">
            <input type="file" accept=".cer,.crt,.pem,.txt" onChange={(e) => readCertificate(e.target.files?.[0])} />
            {certificate && <Badge tone="info">New certificate ready to save</Badge>}
          </FormField>
          <FormField label="Saved ICICI certificate">
            {data.bank_certificate ? (
              <KeyValue items={[
                { label: "Subject", value: data.bank_certificate.subject },
                { label: "Valid until", value: data.bank_certificate.valid_until?.slice(0, 10) || "-" },
              ]} />
            ) : <span className={styles.muted}>None yet</span>}
          </FormField>
          <FullRow>
            <div className={styles.actionRow}>
              <Button iconLeft={KeyRound} loading={busy === "keys"} onClick={() => generate(false)}>
                {data.has_private_key ? "Replace our key pair" : "Create our key pair"}
              </Button>
              {data.client_certificate && (
                <Button iconLeft={Download} onClick={() => integrationsApiService.downloadCertificate()}>
                  Download our certificate for ICICI
                </Button>
              )}
              {data.client_certificate && (
                <span className={styles.muted}>
                  SHA-256 {data.client_certificate.fingerprint}, valid until {data.client_certificate.valid_until?.slice(0, 10)}
                </span>
              )}
            </div>
            <p className={styles.muted}>
              A 4096-bit RSA key pair. The private key stays encrypted in your database and is never shown; send ICICI
              only the certificate.
            </p>
          </FullRow>
        </FormGrid>
      </Card>

      <Card title="Payment callback" subtitle="ICICI posts payment results to this address">
        <div className={styles.actionRow}>
          <Button iconLeft={Link2} loading={busy === "callback"} onClick={issueCallback}>
            {data.has_callback_token ? "Create a new callback URL" : "Create the callback URL"}
          </Button>
          <span className={styles.muted}>Format: {callbackHint}</span>
        </div>
        {data.has_callback_token && !callbackUrl && (
          <p className={styles.muted}>A callback URL exists. A new one replaces it, and ICICI must then be given the new one.</p>
        )}
      </Card>

      <StickyActions start={dirty ? "You have unsaved ICICI changes." : "All ICICI changes saved."}>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save ICICI settings</Button>
      </StickyActions>

      <Modal open={Boolean(callbackUrl)} onClose={() => setCallbackUrl("")} size="md" title="Callback URL for ICICI"
        subtitle="Shown once. Send it only to ICICI."
        footer={<Button variant="primary" onClick={() => setCallbackUrl("")}>Done</Button>}>
        <div className={styles.secretBox}>{callbackUrl}</div>
        <Button iconLeft={Copy} size="sm" onClick={() => copy(callbackUrl)}>Copy</Button>
      </Modal>

      <Modal open={Boolean(generated)} onClose={() => setGenerated(null)} size="md" title="Key pair created"
        subtitle="Send this certificate to ICICI. Your private key stays here."
        footer={<Button variant="primary" onClick={() => setGenerated(null)}>Done</Button>}>
        {generated && (
          <>
            <KeyValue items={[
              { label: "SHA-256", value: generated.fingerprint },
              { label: "Valid until", value: generated.valid_until.slice(0, 10) },
            ]} />
            <Textarea readOnly rows={8} value={generated.certificate_pem} className={styles.pem} />
            <div className={styles.actionRow}>
              <Button iconLeft={Download} size="sm" onClick={() => integrationsApiService.downloadCertificate()}>Download .cer</Button>
              <Button iconLeft={Copy} size="sm" onClick={() => copy(generated.certificate_pem)}>Copy</Button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={confirmReplace} onClose={() => setConfirmReplace(false)} size="sm" title="Replace the key pair?"
        footer={
          <>
            <Button onClick={() => setConfirmReplace(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => generate(true)}>Replace</Button>
          </>
        }>
        ICICI already has the certificate of your current key pair. After replacing it, payments stop working until
        ICICI installs the new certificate.
      </Modal>
    </>
  );
};

const AttendanceSection = ({ data, serverDefault, onSaved }) => {
  const toast = useToast();
  const [form, set, reset] = useSection(data, ATTENDANCE_TEXT);
  const [timeout, setTimeoutSeconds] = useState(data.timeout_seconds || 30);
  const [password, setPassword] = useState("");
  const [clearPassword, setClearPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null);

  const dirty = changed(form, { ...pick(data, ATTENDANCE_TEXT), enabled: data.enabled }, [...ATTENDANCE_TEXT, "enabled"])
    || Number(timeout) !== Number(data.timeout_seconds) || password || clearPassword;

  const save = async () => {
    setSaving(true);
    try {
      const saved = await integrationsApiService.updateAttendance({
        ...form, timeout_seconds: Number(timeout) || 30, password: secretPayload(password, clearPassword),
      });
      onSaved("attendance", saved);
      reset(saved);
      setPassword("");
      setClearPassword(false);
      toast.success("Matrix COSEC settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the Matrix COSEC settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await integrationsApiService.testAttendance());
    } catch (err) {
      setResult({ ok: false, message: err.message || "The test failed." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <ServerDefaultNote active={serverDefault && !data.enabled} what="the nightly attendance sync" />
      <Card title="Matrix COSEC" subtitle="Biometric punches are fetched every night">
        <FormGrid>
          <FullRow>
            <Toggle checked={form.enabled} onChange={(v) => set("enabled", v)} label="Sync attendance from Matrix COSEC" />
          </FullRow>
          <FullRow>
            <FormField label="API address" required help="Your Matrix COSEC (vyom) event API address, starting with https://">
              <TextInput value={form.base_url} maxLength={300} onChange={(e) => set("base_url", e.target.value)}
                placeholder="https://yourcompany.matrixvyom.com/api.svc/v2/event-ta-date" />
            </FormField>
          </FullRow>
          <FormField label="Username" required>
            <TextInput value={form.username} maxLength={150} autoComplete="off" onChange={(e) => set("username", e.target.value)} />
          </FormField>
          <FormField label="Password" required
            help={data.has_password && !clearPassword ? "A password is saved. Leave blank to keep it." : "Stored encrypted; never shown again."}>
            <SavedSecret saved={data.has_password} clear={clearPassword} onClear={setClearPassword}>
              <TextInput type="password" autoComplete="new-password" value={password} disabled={clearPassword}
                placeholder={data.has_password ? "Saved" : ""} onChange={(e) => setPassword(e.target.value)} />
            </SavedSecret>
          </FormField>
          <FormField label="Timeout (seconds)">
            <NumberInput value={timeout} min={5} max={120} onChange={(e) => setTimeoutSeconds(e.target.value)} />
          </FormField>
        </FormGrid>
        <div className={styles.actionRow}>
          <Button iconLeft={PlugZap} onClick={test} loading={testing} disabled={dirty}>Test connection</Button>
          {dirty && <span className={styles.muted}>Save your changes before testing.</span>}
        </div>
        {result && (
          <Alert tone={result.ok ? "success" : "danger"} title={result.ok ? "Connected" : "Not connected"} className={styles.result}>
            {result.message}
          </Alert>
        )}
      </Card>
      <StickyActions start={dirty ? "You have unsaved Matrix COSEC changes." : "All Matrix COSEC changes saved."}>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save Matrix COSEC settings</Button>
      </StickyActions>
    </>
  );
};

const OutlookSection = ({ data, serverDefault, onSaved }) => {
  const toast = useToast();
  const [form, set, reset] = useSection(data, OUTLOOK_TEXT);
  const [secret, setSecret] = useState("");
  const [clearSecret, setClearSecret] = useState(false);
  const [saving, setSaving] = useState(false);

  const dirty = changed(form, { ...pick(data, OUTLOOK_TEXT), enabled: data.enabled }, [...OUTLOOK_TEXT, "enabled"])
    || secret || clearSecret;

  const save = async () => {
    setSaving(true);
    try {
      const saved = await integrationsApiService.updateOutlook({ ...form, client_secret: secretPayload(secret, clearSecret) });
      onSaved("outlook", saved);
      reset(saved);
      setSecret("");
      setClearSecret(false);
      toast.success("Microsoft 365 settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the Microsoft 365 settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ServerDefaultNote active={serverDefault && !data.enabled} what="email sign-in" />
      <Alert tone="info" title="When to use this">
        Only if your Microsoft 365 tenant blocks SMTP passwords. Register an app in Microsoft Entra ID with the
        SMTP.SendAsApp permission, then enter its IDs here. The mailbox and server stay on Settings › Email.
      </Alert>
      <Card title="Microsoft 365 email sign-in (OAuth2)">
        <FormGrid>
          <FullRow>
            <Toggle checked={form.enabled} onChange={(v) => set("enabled", v)} label="Sign in to Microsoft 365 with this app" />
          </FullRow>
          <FormField label="Directory (tenant) ID" required>
            <TextInput value={form.directory_id} maxLength={100} onChange={(e) => set("directory_id", e.target.value)} />
          </FormField>
          <FormField label="Application (client) ID" required>
            <TextInput value={form.client_id} maxLength={100} onChange={(e) => set("client_id", e.target.value)} />
          </FormField>
          <FormField label="Client secret" required
            help={data.has_client_secret && !clearSecret ? "A secret is saved. Leave blank to keep it." : "Stored encrypted; never shown again."}>
            <SavedSecret saved={data.has_client_secret} clear={clearSecret} onClear={setClearSecret}>
              <TextInput type="password" autoComplete="new-password" value={secret} disabled={clearSecret}
                placeholder={data.has_client_secret ? "Saved" : ""} onChange={(e) => setSecret(e.target.value)} />
            </SavedSecret>
          </FormField>
        </FormGrid>
      </Card>
      <StickyActions start={dirty ? "You have unsaved Microsoft 365 changes." : "All Microsoft 365 changes saved."}>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save Microsoft 365 settings</Button>
      </StickyActions>
    </>
  );
};

const SECTIONS = [
  { value: "bank", label: "Bank (ICICI)" },
  { value: "attendance", label: "Attendance (Matrix)" },
  { value: "outlook", label: "Email sign-in" },
];

const IntegrationsContent = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("bank");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await integrationsApiService.get());
    } catch (err) {
      setError(err.message || "Could not load the integrations.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSaved = (key, value) => setData((d) => ({ ...d, [key]: value }));

  let body;
  if (!data) {
    body = error ? (
      <Alert tone="danger" title="Integrations could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
        {error}
      </Alert>
    ) : <Card><Skeleton lines={6} /></Card>;
  } else if (tab === "bank") {
    body = <BankSection key="bank" data={data.bank} serverDefault={data.server_defaults.bank}
      callbackHint={data.callback_url_hint} onSaved={onSaved} />;
  } else if (tab === "attendance") {
    body = <AttendanceSection key="attendance" data={data.attendance} serverDefault={data.server_defaults.attendance} onSaved={onSaved} />;
  } else {
    body = <OutlookSection key="outlook" data={data.outlook} serverDefault={data.server_defaults.outlook} onSaved={onSaved} />;
  }

  return (
    <Page>
      <PageHeader
        subtitle="Connect your own bank, attendance device and email account. Passwords and keys are stored encrypted and never shown again."
        actions={<SegmentedControl size="sm" value={tab} onChange={setTab} ariaLabel="Integration" options={SECTIONS} />}
      />
      {body}
    </Page>
  );
};

export default IntegrationsContent;
