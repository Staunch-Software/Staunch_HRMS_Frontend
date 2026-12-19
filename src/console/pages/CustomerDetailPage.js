// One customer: setup progress, first HR login, plan and modules, host
// names, health, recent console activity, and suspension / deletion.
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Copy, Globe, KeyRound, LifeBuoy, Pause, Play, RefreshCw, Star, Trash2 } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, KeyValue, Modal, Page, PageHeader, Select, Skeleton, StatusPill,
  TextInput, Toggle, useToast,
} from "../../ui";
import { consoleApi, getConsoleUser, ROLE_BILLING, ROLE_OWNER } from "../consoleApi";
import { bytes, shortRevision, when } from "../format";
import styles from "../Console.module.css";

const STEPS = ["Database", "Migrations", "Defaults", "First login", "Active"];

// Long failures carry a traceback: show the first line (which step) and
// the last exception line (the cause).
const errorSummary = (text) => {
  if (text.length <= 300) return text;
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const cause = [...lines].reverse().find((l) => /^[\w.]+(Error|Exception)\b.*:/.test(l));
  return cause && cause !== lines[0] ? `${lines[0]} ${cause}` : lines[0].slice(0, 300);
};

const copy = async (toast, text) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied.");
  } catch {
    toast.error("Select the text and copy it instead.", "Could not copy");
  }
};

const ConfirmByCode = ({ open, slug, title, children, action, tone = "danger", onClose, onConfirm, busy }) => {
  const [typed, setTyped] = useState("");
  useEffect(() => setTyped(""), [open]);
  return (
    <Modal open={open} onClose={onClose} size="sm" title={title}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant={tone} loading={busy} disabled={typed.trim() !== slug} onClick={() => onConfirm(typed.trim())}>{action}</Button>
        </>
      }>
      <div className={styles.stack}>
        {children}
        <FormField label={`Type ${slug} to confirm`}>
          <TextInput data-autofocus value={typed} onChange={(e) => setTyped(e.target.value)} />
        </FormField>
      </div>
    </Modal>
  );
};

const PlanCard = ({ customer, options, canEdit, onSaved }) => {
  const toast = useToast();
  const [plan, setPlan] = useState(customer.plan);
  const [modules, setModules] = useState(customer.modules);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPlan(customer.plan);
    setModules(customer.modules);
  }, [customer.plan, customer.modules]);
  const dirty = plan !== customer.plan || modules.slice().sort().join() !== customer.modules.slice().sort().join();
  const save = async () => {
    setBusy(true);
    try {
      const all = Object.fromEntries(options.modules.map((m) => [m.key, modules.includes(m.key)]));
      onSaved(await consoleApi.updateCustomer(customer.slug, { plan, modules: all }));
      toast.success("Plan and modules saved. The customer's menus update on their next page load.");
    } catch (err) {
      toast.error(err.message, "Not saved");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Plan and modules" subtitle="A module that is off hides its menus; its pages and APIs are refused.">
      <FormField label="Plan">
        <Select options={options.plans.map((p) => ({ value: p, label: p }))} value={plan} isSearchable={false}
          isDisabled={!canEdit} onChange={(v) => setPlan(v || customer.plan)} />
      </FormField>
      <div className={styles.modules}>
        {options.modules.map((m) => (
          <Toggle key={m.key} label={m.label} checked={modules.includes(m.key)} disabled={!canEdit}
            onChange={(on) => setModules((list) => (on ? [...list, m.key] : list.filter((x) => x !== m.key)))} />
        ))}
      </div>
      {canEdit && (
        <div className={styles.row}>
          <Button variant="primary" loading={busy} disabled={!dirty} onClick={save}>Save plan and modules</Button>
          {dirty && <span className={styles.muted}>Unsaved changes.</span>}
        </div>
      )}
    </Card>
  );
};

const DomainsCard = ({ customer, owner, onSaved }) => {
  const toast = useToast();
  const [host, setHost] = useState("");
  const [kind, setKind] = useState("app");
  const [busy, setBusy] = useState("");
  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      onSaved(await fn());
      if (message) toast.success(message);
    } catch (err) {
      toast.error(err.message, "Not done");
    } finally {
      setBusy("");
    }
  };
  const columns = [
    {
      key: "host", header: "Host name", minWidth: 220,
      render: (d) => (
        <span className={styles.cellMain}>
          <strong>{d.host}</strong>
          {d.dns_record && <span className={styles.mono}>DNS: {d.dns_record}</span>}
        </span>
      ),
    },
    {
      key: "state", header: "State",
      render: (d) => (
        <span className={styles.badges}>
          {d.is_primary && <Badge tone="primary" size="sm">Primary</Badge>}
          {d.kind === "careers" && <Badge tone="info" size="sm">Careers site</Badge>}
          {d.verified ? <Badge tone="success" size="sm">Live</Badge> : <Badge tone="warning" size="sm">Waiting for DNS</Badge>}
        </span>
      ),
    },
  ];
  return (
    <Card title="Host names" subtitle="Only live names reach the customer. A new name goes live once its DNS points at the server.">
      <DataTable columns={columns} rows={customer.domains} dense
        rowActions={owner ? (d) => (
          <span className={styles.row}>
            {!d.verified && (
              <Button size="sm" iconLeft={CheckCircle2} loading={busy === `v${d.id}`}
                onClick={() => run(`v${d.id}`, () => consoleApi.verifyDomain(customer.slug, d.id), `${d.host} is live.`)}>
                Check DNS
              </Button>
            )}
            {d.verified && !d.is_primary && d.kind !== "careers" && (
              <Button size="sm" variant="ghost" iconLeft={Star} loading={busy === `p${d.id}`}
                onClick={() => run(`p${d.id}`, () => consoleApi.primaryDomain(customer.slug, d.id), `${d.host} is now primary.`)}>
                Make primary
              </Button>
            )}
            {!d.is_primary && (
              <Button size="sm" variant="ghost" iconLeft={Trash2} loading={busy === `r${d.id}`}
                onClick={() => run(`r${d.id}`, () => consoleApi.removeDomain(customer.slug, d.id), `${d.host} removed.`)}>
                Remove
              </Button>
            )}
          </span>
        ) : undefined} />
      {owner && (
        <div className={styles.row} style={{ marginTop: 12 }}>
          <TextInput value={host} placeholder={kind === "careers" ? "careers.customer.com" : "hr.customer.com"}
            onChange={(e) => setHost(e.target.value.trim())} style={{ maxWidth: 320 }} />
          <div style={{ minWidth: 200 }}>
            <Select value={kind} isSearchable={false} onChange={(v) => setKind(v || "app")} aria-label="Host name kind"
              options={[{ value: "app", label: "HR app and portal" }, { value: "careers", label: "Careers site" }]} />
          </div>
          <Button iconLeft={Globe} loading={busy === "add"} disabled={!host}
            onClick={() => run("add", () => consoleApi.addDomain(customer.slug, host, kind), "Added. Ask the customer to create the DNS record shown.").then(() => setHost(""))}>
            Add host name
          </Button>
        </div>
      )}
    </Card>
  );
};

const HealthCard = ({ slug }) => {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    consoleApi.customerHealth(slug).then(setHealth).catch((err) => setError(err.message));
  }, [slug]);
  useEffect(() => {
    load();
  }, [load]);
  return (
    <Card title="Health" actions={<Button size="sm" variant="ghost" iconLeft={RefreshCw} onClick={load}>Refresh</Button>}>
      {error && <Alert tone="danger" title="Health check failed">{error}</Alert>}
      {!health && !error && <Skeleton lines={4} />}
      {health && (
        <>
          {health.problems.length > 0 && (
            <div className={styles.badges} style={{ marginBottom: 12 }}>
              {health.problems.map((p) => <Badge key={p} tone="warning" size="sm">{p}</Badge>)}
            </div>
          )}
          <KeyValue columns={2} items={[
            { label: "Database version", value: `${shortRevision(health.schema_revision)}${health.schema_behind ? " (behind)" : ""}` },
            { label: "Database size", value: bytes(health.database_bytes) },
            { label: "Last attendance sync", value: health.last_sync_at ? `${when(health.last_sync_at)} (${health.last_sync_status})` : "-" },
            { label: "Last backup", value: when(health.last_backup_at) },
            { label: "Emails failed / queued", value: `${health.failed_emails} / ${health.queued_emails}` },
            { label: "Failed jobs (24 h)", value: health.failed_jobs_24h },
            health.last_job_error && { label: "Last job error", value: health.last_job_error, span: 2 },
            health.error && { label: "Check error", value: health.error, span: 2 },
          ]} />
        </>
      )}
    </Card>
  );
};

const ActivityCard = ({ slug, refreshKey }) => {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    consoleApi.audit(slug).then(setRows).catch(() => setRows([]));
  }, [slug, refreshKey]);
  return (
    <Card title="Console activity" subtitle="What Staunch staff did for this customer" padding="none">
      <DataTable dense rows={(rows || []).slice(0, 25)} loading={!rows}
        columns={[
          { key: "at", header: "When", render: (a) => when(a.at), minWidth: 150 },
          { key: "actor", header: "Who" },
          { key: "summary", header: "What", minWidth: 300 },
        ]}
        emptyState={{ title: "No console activity yet" }} />
    </Card>
  );
};

const CustomerDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const user = getConsoleUser();
  const owner = user?.role === ROLE_OWNER;
  const [customer, setCustomer] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [firstLogin, setFirstLogin] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      setCustomer(await consoleApi.customer(slug));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    consoleApi.options().then(setOptions).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    document.title = `${customer?.name || slug} · Staunch HRMS Console`;
  }, [customer?.name, slug]);

  // Poll while the customer is being set up.
  const settingUp = customer && (customer.status === "Provisioning" || customer.provisioning_running);
  useEffect(() => {
    if (!settingUp) return undefined;
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [settingUp, load]);

  const saved = (c) => {
    setCustomer(c);
    setTick((t) => t + 1);
  };

  const act = async (key, fn, message) => {
    setBusy(key);
    try {
      const result = await fn();
      if (result && result.slug) saved(result);
      if (message) toast.success(message);
      return result;
    } catch (err) {
      toast.error(err.message, "Not done");
      return null;
    } finally {
      setBusy("");
    }
  };

  const showFirstLogin = async () => {
    const result = await act("first", () => consoleApi.firstLogin(slug));
    if (result) {
      setFirstLogin(result);
      load();
    }
  };

  if (!customer) {
    return (
      <Page>
        <PageHeader title={slug} breadcrumbs={[{ label: "Customers", to: "/console/customers" }, { label: slug }]} />
        {error ? <Alert tone="danger" title="Could not load the customer" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert> : <Card><Skeleton lines={6} /></Card>}
      </Page>
    );
  }

  const status = customer.status;
  const actions = (
    <>
      <Button iconLeft={RefreshCw} onClick={load}>Refresh</Button>
      {status === "Active" && user?.role !== ROLE_BILLING && (
        <Button iconLeft={LifeBuoy} onClick={() => navigate(`/console/support?slug=${slug}`)}>Support access</Button>
      )}
      {owner && status === "Active" && (
        <Button iconLeft={Pause} loading={busy === "suspend"} onClick={() => setConfirm("suspend")}>Suspend</Button>
      )}
      {owner && (status === "Suspended" || status === "Deleting") && (
        <Button iconLeft={Play} loading={busy === "resume"}
          onClick={() => act("resume", () => consoleApi.resume(slug), `${customer.name} is active again.`)}>
          {status === "Deleting" ? "Cancel deletion" : "Resume"}
        </Button>
      )}
    </>
  );

  return (
    <Page>
      <PageHeader title={customer.name} subtitle={customer.primary_host ? `https://${customer.primary_host}` : slug}
        breadcrumbs={[{ label: "Customers", to: "/console/customers" }, { label: customer.name }]} actions={actions}>
        <StatusPill status={status} />
      </PageHeader>

      {status === "Provisioning" && (
        <Card title="Setting up" subtitle={customer.provisioning_running ? "Running now; this page updates by itself." : "Stopped."}>
          <div className={styles.steps}>
            {STEPS.map((label, i) => (
              <Badge key={label} size="sm" tone={customer.provision_step > i ? "success" : customer.provision_step === i ? "info" : "neutral"}>
                {i + 1}. {label}
              </Badge>
            ))}
          </div>
          {customer.last_error && (
            <Alert tone="danger" title="Setup failed">
              {errorSummary(customer.last_error)}
              {customer.last_error.length > 300 && (
                <details>
                  <summary>Details</summary>
                  <pre className={styles.mono} style={{ whiteSpace: "pre-wrap", maxHeight: 240, overflow: "auto" }}>{customer.last_error}</pre>
                </details>
              )}
            </Alert>
          )}
          {owner && !customer.provisioning_running && (
            <div className={styles.row} style={{ marginTop: 12 }}>
              <Button variant="primary" loading={busy === "provision"}
                onClick={() => act("provision", () => consoleApi.resumeProvisioning(slug), "Setup resumed.")}>
                Resume setup
              </Button>
              <Button variant="danger" iconLeft={Trash2} onClick={() => setConfirm("delete")}>Delete unfinished customer</Button>
            </div>
          )}
        </Card>
      )}

      {customer.first_login_ready && (
        <Alert tone="success" title="Ready: the first HR login is waiting"
          action={owner ? <Button size="sm" variant="primary" iconLeft={KeyRound} loading={busy === "first"} onClick={showFirstLogin}>Show first login</Button> : null}>
          {owner ? "Show it once and pass it to the customer's HR contact. It is forgotten after that." : "An Owner can show it."}
        </Alert>
      )}

      {status === "Deleting" && (
        <Alert tone="danger" title={`Deletion requested ${when(customer.deletion_requested_at)}`}>
          The site is closed. The database and its keys can be deleted from {when(customer.deletion_due)}.
          Until then, Cancel deletion brings the customer back unchanged.
        </Alert>
      )}

      <div className={styles.grid2}>
        <Card title="Overview">
          <KeyValue columns={2} items={[
            { label: "Customer code", value: customer.slug },
            { label: "Plan", value: customer.plan },
            { label: "Created", value: when(customer.created_at) },
            { label: "Database version", value: `${shortRevision(customer.schema_revision)}${customer.schema_behind ? " (behind)" : ""}` },
            { label: "Modules on", value: `${customer.modules.length} of ${options?.modules.length || 6}` },
            { label: "Integrations", value: customer.env_integrations ? "Server .env (original installation)" : "Own settings" },
          ]} />
        </Card>
        {status !== "Provisioning" ? <HealthCard slug={slug} key={tick} /> : <Card title="Health"><p className={styles.muted}>Available once setup finishes.</p></Card>}
      </div>

      {options && (
        <PlanCard customer={customer} options={options} onSaved={saved}
          canEdit={user?.role === ROLE_OWNER || user?.role === ROLE_BILLING} />
      )}
      <DomainsCard customer={customer} owner={owner} onSaved={saved} />
      <ActivityCard slug={slug} refreshKey={tick} />

      {owner && !customer.env_integrations && (status === "Active" || status === "Suspended" || status === "Deleting") && (
        <Card title="Delete customer" className={styles.danger}
          subtitle="Two steps: close the site and start the waiting period, then delete the database and its keys.">
          <div className={styles.row}>
            {status !== "Deleting" && (
              <Button variant="danger" iconLeft={Trash2} onClick={() => setConfirm("request")}>Request deletion</Button>
            )}
            {status === "Deleting" && (
              <Button variant="danger" iconLeft={Trash2} onClick={() => setConfirm("delete")}>Delete database and keys</Button>
            )}
          </div>
        </Card>
      )}

      <ConfirmByCode open={confirm === "suspend"} slug={slug} title={`Suspend ${customer.name}?`} action="Suspend" tone="primary"
        busy={busy === "suspend"} onClose={() => setConfirm(null)}
        onConfirm={() => act("suspend", () => consoleApi.suspend(slug), "Suspended.").then(() => setConfirm(null))}>
        <p className={styles.muted}>Everyone at {customer.name} is signed out and sees "account suspended". Background jobs stop. Nothing is deleted.</p>
      </ConfirmByCode>
      <ConfirmByCode open={confirm === "request"} slug={slug} title={`Request deletion of ${customer.name}?`} action="Request deletion"
        busy={busy === "request"} onClose={() => setConfirm(null)}
        onConfirm={(typed) => act("request", () => consoleApi.requestDeletion(slug, typed), "Deletion requested.").then(() => setConfirm(null))}>
        <p className={styles.muted}>The site closes now. The data stays for the waiting period; take a final export first if the customer wants one.</p>
      </ConfirmByCode>
      <ConfirmByCode open={confirm === "delete"} slug={slug} title={`Delete ${customer.name} permanently?`} action="Delete permanently"
        busy={busy === "delete"} onClose={() => setConfirm(null)}
        onConfirm={async (typed) => {
          const done = await act("delete", () => consoleApi.deleteCustomer(slug, typed).then(() => true), "Customer deleted.");
          setConfirm(null);
          if (done) navigate("/console/customers");
        }}>
        <Alert tone="danger" title="This cannot be undone">
          The database, its login and its encryption keys are removed. Old backups of this customer can no longer be decrypted.
        </Alert>
      </ConfirmByCode>

      <Modal open={Boolean(firstLogin)} onClose={() => setFirstLogin(null)} size="sm" title="First HR login"
        subtitle="Shown once. They must choose a new password at first sign-in."
        footer={<Button variant="primary" onClick={() => setFirstLogin(null)}>Done</Button>}>
        {firstLogin && (
          <div className={styles.stack}>
            <KeyValue columns={1} items={[
              { label: "Site", value: firstLogin.sign_in_url || "-" },
              { label: "Username", value: firstLogin.username },
            ]} />
            <div className={styles.secret}>{firstLogin.temporary_password}</div>
            <Button size="sm" iconLeft={Copy} onClick={() => copy(toast, `${firstLogin.sign_in_url || ""}\nUsername: ${firstLogin.username}\nTemporary password: ${firstLogin.temporary_password}`)}>
              Copy all
            </Button>
          </div>
        )}
      </Modal>
    </Page>
  );
};

export default CustomerDetailPage;
