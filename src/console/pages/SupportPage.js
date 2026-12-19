// Support access: ask for time-boxed access to one customer's site, open
// it in a new tab, end it. The customer sees each visit in their Activity
// History.
import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, LifeBuoy, XCircle } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, Page, PageHeader, Select, Textarea, Toggle, useToast,
} from "../../ui";
import { consoleApi, getConsoleUser, ROLE_BILLING, ROLE_OWNER } from "../consoleApi";
import { when } from "../format";
import styles from "../Console.module.css";

const SupportPage = () => {
  const toast = useToast();
  const [params] = useSearchParams();
  const user = getConsoleUser();
  const owner = user?.role === ROLE_OWNER;
  const canRequest = user?.role !== ROLE_BILLING;
  const [customers, setCustomers] = useState([]);
  const [grants, setGrants] = useState(null);
  const [maxHours, setMaxHours] = useState(4);
  const [form, setForm] = useState({ tenant_slug: params.get("slug") || "", reason: "", hours: 1, allow_changes: false });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [list, active, opts] = await Promise.all([consoleApi.customers(), consoleApi.grants(), consoleApi.options()]);
      setCustomers(list.filter((c) => c.status === "Active"));
      setGrants(active);
      setMaxHours(opts.support_max_hours);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    document.title = "Support access · Staunch HRMS Console";
    load();
  }, [load]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const request = async () => {
    setBusy("create");
    try {
      await consoleApi.createGrant({ ...form, hours: Number(form.hours) });
      toast.success("Access granted. Open it from the list below.");
      setForm((f) => ({ ...f, reason: "", allow_changes: false }));
      load();
    } catch (err) {
      toast.error(err.message, "Not granted");
    } finally {
      setBusy("");
    }
  };

  const open = async (grant) => {
    setBusy(`o${grant.id}`);
    try {
      const { url } = await consoleApi.openGrant(grant.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err.message, "Could not open");
    } finally {
      setBusy("");
    }
  };

  const end = async (grant) => {
    setBusy(`e${grant.id}`);
    try {
      await consoleApi.revokeGrant(grant.id);
      toast.success("Access ended. Open sessions stop within a few seconds.");
      load();
    } catch (err) {
      toast.error(err.message, "Not ended");
    } finally {
      setBusy("");
    }
  };

  const hourOptions = [0.5, 1, 2, 3, 4, 6, 8].filter((h) => h <= maxHours).map((h) => ({ value: h, label: `${h} h` }));
  const columns = [
    {
      key: "tenant_slug", header: "Customer", minWidth: 160,
      render: (g) => <span className={styles.cellMain}><strong>{g.tenant_slug}</strong><span className={styles.cellSub}>{g.staff_name}</span></span>,
    },
    { key: "reason", header: "Reason", minWidth: 260 },
    { key: "mode", header: "Mode", render: (g) => <Badge size="sm" tone={g.allow_changes ? "warning" : "neutral"}>{g.allow_changes ? "Changes allowed" : "Read-only"}</Badge> },
    { key: "expires_at", header: "Until", minWidth: 150, render: (g) => when(g.expires_at) },
    {
      key: "active", header: "State",
      render: (g) => g.active ? <Badge tone="success" size="sm">Active</Badge>
        : <Badge size="sm">{g.revoked_at ? `Ended by ${g.revoked_by}` : "Expired"}</Badge>,
    },
  ];

  return (
    <Page>
      <PageHeader title="Support access" subtitle={`Time-boxed access to one customer's site, at most ${maxHours} hours. The customer sees every visit.`} />
      {error && <Alert tone="danger" title="Could not load">{error}</Alert>}
      {canRequest && (
        <Card title="Ask for access">
          <div className={styles.stack}>
            <div className={styles.grid2}>
              <FormField label="Customer" required>
                <Select options={customers.map((c) => ({ value: c.slug, label: `${c.name} (${c.slug})` }))} value={form.tenant_slug || null}
                  onChange={(v) => set("tenant_slug", v || "")} placeholder="Choose an active customer" />
              </FormField>
              <FormField label="For">
                <Select options={hourOptions} value={Number(form.hours)} isSearchable={false} onChange={(v) => set("hours", v || 1)} />
              </FormField>
            </div>
            <FormField label="Reason" required help="At least 10 characters. The customer reads this in their Activity History.">
              <Textarea rows={2} maxLength={1000} value={form.reason} onChange={(e) => set("reason", e.target.value)}
                placeholder="Ticket 123: payroll run for March shows the wrong LOP" />
            </FormField>
            {owner && (
              <Toggle checked={form.allow_changes} onChange={(v) => set("allow_changes", v)} label="Allow changes"
                description="Off: support can only look. On: support can change data, and every change is in the customer's history." />
            )}
            <div>
              <Button variant="primary" iconLeft={LifeBuoy} loading={busy === "create"}
                disabled={!form.tenant_slug || form.reason.trim().length < 10} onClick={request}>
                Grant access
              </Button>
            </div>
          </div>
        </Card>
      )}
      <Card title="Recent access" padding="none">
        <DataTable columns={columns} rows={grants || []} loading={!grants && !error}
          emptyState={{ title: "No support access yet" }}
          rowActions={(g) => g.active ? (
            <span className={styles.row}>
              {g.staff_username === user?.username && (
                <Button size="sm" variant="primary" iconLeft={ExternalLink} loading={busy === `o${g.id}`} onClick={() => open(g)}>Open site</Button>
              )}
              {(g.staff_username === user?.username || owner) && (
                <Button size="sm" variant="ghost" iconLeft={XCircle} loading={busy === `e${g.id}`} onClick={() => end(g)}>End</Button>
              )}
            </span>
          ) : null} />
      </Card>
    </Page>
  );
};

export default SupportPage;
