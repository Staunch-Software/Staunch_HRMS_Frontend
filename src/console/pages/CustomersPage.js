import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";
import {
  Alert, Badge, Button, Card, Checkbox, DataTable, FormField, Modal, Page, PageHeader, SearchInput, Select, StatusPill,
  TextInput, Toolbar, useToast,
} from "../../ui";
import { consoleApi, getConsoleUser, ROLE_OWNER } from "../consoleApi";
import { when } from "../format";
import styles from "../Console.module.css";

const SLUG_HELP = "3-30 lowercase letters, digits or hyphens. Becomes the site address and cannot change.";

const CreateCustomer = ({ open, onClose, options }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ slug: "", name: "", plan: "standard", hr_username: "hr.admin", modules: [] });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && options) {
      setForm({ slug: "", name: "", plan: options.plans[0], hr_username: "hr.admin", modules: options.modules.map((m) => m.key) });
    }
  }, [open, options]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleModule = (key, on) => set("modules", on ? [...form.modules, key] : form.modules.filter((m) => m !== key));

  const create = async () => {
    setBusy(true);
    try {
      const created = await consoleApi.createCustomer({ ...form, slug: form.slug.trim().toLowerCase(), name: form.name.trim() });
      toast.success(`Setting up ${created.name}. This takes a minute.`);
      onClose();
      navigate(`/console/customers/${created.slug}`);
    } catch (err) {
      toast.error(err.message, "Not created");
    } finally {
      setBusy(false);
    }
  };

  const address = form.slug && options?.base_domain ? `${form.slug.trim().toLowerCase()}.${options.base_domain}` : null;

  return (
    <Modal open={open} onClose={onClose} size="md" title="New customer"
      subtitle="Creates the database, loads the defaults and makes the first HR login"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={busy} disabled={!form.slug.trim() || form.name.trim().length < 2} onClick={create}>
            Create customer
          </Button>
        </>
      }>
      {!options?.base_domain && (
        <Alert tone="warning" title="TENANT_BASE_DOMAIN is not set">Customers cannot be created until it is set on the server.</Alert>
      )}
      <div className={styles.stack}>
        <FormField label="Company name" required>
          <TextInput data-autofocus value={form.name} maxLength={200} onChange={(e) => set("name", e.target.value)} />
        </FormField>
        <FormField label="Customer code" required help={address ? `Site: https://${address}` : SLUG_HELP}>
          <TextInput value={form.slug} maxLength={30} onChange={(e) => set("slug", e.target.value.replace(/[^a-zA-Z0-9-]/g, ""))} />
        </FormField>
        <FormField label="Plan">
          <Select options={(options?.plans || []).map((p) => ({ value: p, label: p }))} value={form.plan}
            isSearchable={false} onChange={(v) => set("plan", v || "standard")} />
        </FormField>
        <FormField label="Modules">
          <div className={styles.badges}>
            {(options?.modules || []).map((m) => (
              <Checkbox key={m.key} label={m.label} checked={form.modules.includes(m.key)} onChange={(e) => toggleModule(m.key, e.target.checked)} />
            ))}
          </div>
        </FormField>
        <FormField label="First HR username" help="Gets a temporary password, shown to you once when setup finishes.">
          <TextInput value={form.hr_username} maxLength={150} onChange={(e) => set("hr_username", e.target.value.replace(/\s/g, ""))} />
        </FormField>
      </div>
    </Modal>
  );
};

const CustomersPage = () => {
  const navigate = useNavigate();
  const owner = getConsoleUser()?.role === ROLE_OWNER;
  const [rows, setRows] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [customers, opts] = await Promise.all([consoleApi.customers(), consoleApi.options()]);
      setRows(customers);
      setOptions(opts);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    document.title = "Customers · Staunch HRMS Console";
    load();
  }, [load]);

  const term = search.trim().toLowerCase();
  const visible = (rows || []).filter((r) => !term || r.slug.includes(term) || r.name.toLowerCase().includes(term)
    || (r.primary_host || "").includes(term));

  const columns = [
    {
      key: "name", header: "Customer", minWidth: 220,
      render: (r) => (
        <span className={styles.cellMain}>
          <strong>{r.name}</strong>
          <span className={styles.cellSub}>{r.slug}{r.env_integrations ? " · original installation" : ""}</span>
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusPill status={r.status} size="sm" /> },
    { key: "plan", header: "Plan" },
    { key: "modules", header: "Modules", render: (r) => `${r.modules.length} of ${options?.modules.length || 6}` },
    { key: "primary_host", header: "Site", minWidth: 200, render: (r) => r.primary_host || "-" },
    {
      key: "schema", header: "Database",
      render: (r) => r.status === "Provisioning" ? <Badge tone="info" size="sm">Setting up</Badge>
        : r.schema_behind ? <Badge tone="warning" size="sm">Behind</Badge> : <Badge tone="success" size="sm">Up to date</Badge>,
    },
    { key: "created_at", header: "Created", render: (r) => when(r.created_at), minWidth: 150 },
  ];

  return (
    <Page>
      <PageHeader title="Customers" subtitle="Every company on Staunch HRMS, each with its own database."
        actions={
          <>
            <Button iconLeft={RefreshCw} onClick={load}>Refresh</Button>
            {owner && <Button variant="primary" iconLeft={Plus} onClick={() => setCreating(true)}>New customer</Button>}
          </>
        } />
      {error && <Alert tone="danger" title="Could not load customers" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <Toolbar inset>
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, code or site" />
        </Toolbar>
        <DataTable stackOnMobile columns={columns} rows={visible} rowKey="slug" loading={!rows && !error}
          onRowClick={(r) => navigate(`/console/customers/${r.slug}`)}
          emptyState={{ title: "No customers yet", description: owner ? "Create the first one with New customer." : undefined }} />
      </Card>
      <CreateCustomer open={creating} onClose={() => setCreating(false)} options={options} />
    </Page>
  );
};

export default CustomersPage;
