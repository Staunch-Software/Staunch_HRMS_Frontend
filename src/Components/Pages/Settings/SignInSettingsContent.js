// Settings > Sign-in Methods: how this company's people may sign in.
// Password sign-in is always on; Microsoft uses the company's own Entra app.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, FormField, KeyValue, Page, PageHeader, Skeleton, TextInput, Toggle, useToast } from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { apiGet, apiPutJson } from "../../../services/apiClient";
import styles from "./Integrations.module.css";

const FIELDS = ["microsoft_enabled", "microsoft_tenant_id", "microsoft_client_id", "domains", "email_code_enabled",
  "guest_accounts_enabled"];

const toForm = (data) => ({
  microsoft_enabled: Boolean(data.microsoft_enabled),
  microsoft_tenant_id: data.microsoft_tenant_id || "",
  microsoft_client_id: data.microsoft_client_id || "",
  domains: (data.work_email_domains || []).join(", "),
  email_code_enabled: Boolean(data.email_code_enabled),
  guest_accounts_enabled: Boolean(data.guest_accounts_enabled),
});

const SignInSettingsContent = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const value = await apiGet("/settings/sign-in");
      setData(value);
      setForm(toForm(value));
    } catch (err) {
      setError(err.message || "Could not load the sign-in settings.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const saved = await apiPutJson("/settings/sign-in", {
        microsoft_enabled: form.microsoft_enabled,
        microsoft_tenant_id: form.microsoft_tenant_id.trim() || null,
        microsoft_client_id: form.microsoft_client_id.trim() || null,
        work_email_domains: form.domains.split(",").map((d) => d.trim()).filter(Boolean),
        email_code_enabled: form.email_code_enabled,
        guest_accounts_enabled: form.microsoft_enabled && form.guest_accounts_enabled,
      });
      setData(saved);
      setForm(toForm(saved));
      toast.success("Sign-in settings saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the sign-in settings.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <Page>
        <PageHeader subtitle="Choose how your employees and HR team can sign in." />
        {error ? (
          <Alert tone="danger" title="Sign-in settings could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
            {error}
          </Alert>
        ) : <Card><Skeleton lines={6} /></Card>}
      </Page>
    );
  }

  const initial = toForm(data);
  const dirty = FIELDS.some((k) => String(form[k]) !== String(initial[k]));
  const clientId = form.microsoft_client_id.trim() || "<application-id>";

  return (
    <Page>
      <PageHeader subtitle="Choose how your employees and HR team can sign in. Password sign-in is always available." />

      <Card title="Microsoft (work accounts)">
        <FormGrid>
          <FullRow>
            <Toggle checked={form.microsoft_enabled} onChange={(v) => set("microsoft_enabled", v)}
              label="Allow sign-in with Microsoft"
              description="People sign in with their company Microsoft account. The first time, HR approves the link to their employee record." />
          </FullRow>
          <FormField label="Directory (tenant) ID" required={form.microsoft_enabled}>
            <TextInput value={form.microsoft_tenant_id} maxLength={36} placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(e) => set("microsoft_tenant_id", e.target.value)} />
          </FormField>
          <FormField label="Application (client) ID" required={form.microsoft_enabled}>
            <TextInput value={form.microsoft_client_id} maxLength={36} placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(e) => set("microsoft_client_id", e.target.value)} />
          </FormField>
          <FullRow>
            <FormField label="Work email domains" help="Comma-separated, for example example.com. Microsoft accounts on these domains can ask HR for access.">
              <TextInput value={form.domains} maxLength={500} onChange={(e) => set("domains", e.target.value)} />
            </FormField>
          </FullRow>
        </FormGrid>
        <Alert tone="info" title="Set up the app in Microsoft Entra ID" className={styles.result}>
          Register a single-tenant app. Under Authentication add a Single-page application platform with the redirect URI
          below. Under Expose an API set the Application ID URI to api://{clientId} and add the scope access_as_user.
          No client secret is needed.
        </Alert>
        <KeyValue columns={1} items={[
          { label: "Redirect URI", value: data.redirect_uri || "Set this company's web address first" },
          { label: "Scope", value: `api://${clientId}/access_as_user` },
        ]} />
      </Card>

      <Card title="Personal email">
        <FormGrid>
          <FullRow>
            <Toggle checked={form.email_code_enabled} onChange={(v) => set("email_code_enabled", v)}
              label="Allow sign-in with a code sent to the personal email"
              description="For employees without a work account. The code goes to the personal email on their employee record, and HR approves each person once. HR accounts cannot use this." />
          </FullRow>
          <FullRow>
            <Toggle checked={form.microsoft_enabled && form.guest_accounts_enabled} disabled={!form.microsoft_enabled}
              onChange={(v) => set("guest_accounts_enabled", v)}
              label="Allow Microsoft guest accounts on the personal email"
              description="Employees can ask for a Microsoft guest invitation to your directory on their personal email, then sign in with Microsoft. Needs Microsoft sign-in above and the Microsoft app on Settings › Integrations › Email sign-in (with the User.Invite.All permission)." />
          </FullRow>
        </FormGrid>
        {form.guest_accounts_enabled && form.microsoft_enabled && !data.outlook_connected && (
          <Alert tone="warning" title="Microsoft app not connected" className={styles.result}>
            Guest invitations are sent through the Microsoft app on Settings › Integrations › Email sign-in. Set that up first.
          </Alert>
        )}
      </Card>

      <StickyActions start={dirty ? "You have unsaved sign-in changes." : "All sign-in changes saved."}>
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>Save sign-in settings</Button>
      </StickyActions>
    </Page>
  );
};

export default SignInSettingsContent;
