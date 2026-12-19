// Staff logins for the console (Owner only). Temporary passwords are
// shown once; two-factor is set up by the person at their first sign-in.
import React, { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Plus, ShieldOff } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, Modal, Page, PageHeader, Select, StatusPill, TextInput, Toggle, useToast,
} from "../../ui";
import { consoleApi, getConsoleUser } from "../consoleApi";
import { when } from "../format";
import styles from "../Console.module.css";

const ROLE_OPTIONS = [
  { value: "Owner", label: "Owner: everything, including customers, releases and staff" },
  { value: "Support", label: "Support: health and support access" },
  { value: "Billing", label: "Billing: plans and modules" },
];

const StaffPage = () => {
  const toast = useToast();
  const me = getConsoleUser();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ username: "", display_name: "", role: "Support" });
  const [editing, setEditing] = useState(null);
  const [password, setPassword] = useState(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    consoleApi.users().then(setRows).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    document.title = "Staff logins · Staunch HRMS Console";
    load();
  }, [load]);

  const act = async (key, fn, message) => {
    setBusy(key);
    try {
      const result = await fn();
      if (message) toast.success(message);
      load();
      return result;
    } catch (err) {
      toast.error(err.message, "Not done");
      return null;
    } finally {
      setBusy("");
    }
  };

  const create = async () => {
    const result = await act("create", () => consoleApi.createUser(form));
    if (result) {
      setCreating(false);
      setForm({ username: "", display_name: "", role: "Support" });
      setPassword({ username: result.user.username, value: result.temporary_password });
    }
  };

  const resetPassword = async (user) => {
    const result = await act(`p${user.id}`, () => consoleApi.resetPassword(user.id));
    if (result) setPassword({ username: user.username, value: result.temporary_password });
  };

  const saveEdit = async () => {
    const result = await act("edit", () => consoleApi.updateUser(editing.id, {
      display_name: editing.display_name, role: editing.role, is_active: editing.is_active,
    }), "Saved. Their open sessions are signed out if the role or access changed.");
    if (result) setEditing(null);
  };

  const columns = [
    {
      key: "username", header: "Login", minWidth: 180,
      render: (u) => <span className={styles.cellMain}><strong>{u.display_name}</strong><span className={styles.cellSub}>{u.username}</span></span>,
    },
    { key: "role", header: "Role" },
    { key: "is_active", header: "Status", render: (u) => <StatusPill status={u.is_active ? "Active" : "Disabled"} size="sm" /> },
    {
      key: "security", header: "Sign-in",
      render: (u) => (
        <span className={styles.badges}>
          {u.totp_enabled ? <Badge tone="success" size="sm">Two-factor on</Badge> : <Badge tone="warning" size="sm">Two-factor not set up</Badge>}
          {u.must_change_password && <Badge size="sm">Temporary password</Badge>}
        </span>
      ),
    },
    { key: "last_login_at", header: "Last sign-in", minWidth: 150, render: (u) => when(u.last_login_at) },
  ];

  return (
    <Page>
      <PageHeader title="Staff logins" subtitle="Who at Staunch can use this console."
        actions={<Button variant="primary" iconLeft={Plus} onClick={() => setCreating(true)}>New login</Button>} />
      {error && <Alert tone="danger" title="Could not load logins">{error}</Alert>}
      <Card padding="none">
        <DataTable columns={columns} rows={rows || []} loading={!rows && !error}
          rowActions={(u) => (
            <span className={styles.row}>
              <Button size="sm" variant="ghost" onClick={() => setEditing({ ...u })}>Edit</Button>
              <Button size="sm" variant="ghost" iconLeft={KeyRound} loading={busy === `p${u.id}`} onClick={() => resetPassword(u)}>Reset password</Button>
              {u.totp_enabled && (
                <Button size="sm" variant="ghost" iconLeft={ShieldOff} loading={busy === `t${u.id}`}
                  onClick={() => act(`t${u.id}`, () => consoleApi.resetTwoFactor(u.id), `${u.username} sets up two-factor again at next sign-in.`)}>
                  Reset two-factor
                </Button>
              )}
            </span>
          )} />
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} size="sm" title="New console login"
        footer={
          <>
            <Button onClick={() => setCreating(false)}>Cancel</Button>
            <Button variant="primary" loading={busy === "create"} disabled={form.username.length < 3 || form.display_name.trim().length < 2} onClick={create}>Create</Button>
          </>
        }>
        <div className={styles.stack}>
          <FormField label="Name" required>
            <TextInput data-autofocus value={form.display_name} maxLength={150} onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))} />
          </FormField>
          <FormField label="Username" required>
            <TextInput value={form.username} maxLength={150} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.replace(/\s/g, "").toLowerCase() }))} />
          </FormField>
          <FormField label="Role">
            <Select options={ROLE_OPTIONS} value={form.role} isSearchable={false} onChange={(v) => setForm((f) => ({ ...f, role: v || "Support" }))} />
          </FormField>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} size="sm" title={editing ? `Edit ${editing.username}` : ""}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" loading={busy === "edit"} onClick={saveEdit}>Save</Button>
          </>
        }>
        {editing && (
          <div className={styles.stack}>
            <FormField label="Name">
              <TextInput value={editing.display_name} maxLength={150} onChange={(e) => setEditing((u) => ({ ...u, display_name: e.target.value }))} />
            </FormField>
            <FormField label="Role">
              <Select options={ROLE_OPTIONS} value={editing.role} isSearchable={false} isDisabled={editing.id === me?.id}
                onChange={(v) => setEditing((u) => ({ ...u, role: v || u.role }))} />
            </FormField>
            <Toggle checked={editing.is_active} disabled={editing.id === me?.id} label="Can sign in"
              onChange={(v) => setEditing((u) => ({ ...u, is_active: v }))} />
          </div>
        )}
      </Modal>

      <Modal open={Boolean(password)} onClose={() => setPassword(null)} size="sm" title="Temporary password"
        subtitle={password ? `For ${password.username}. Shown once; they choose their own at first sign-in.` : ""}
        footer={<Button variant="primary" onClick={() => setPassword(null)}>Done</Button>}>
        {password && (
          <div className={styles.stack}>
            <div className={styles.secret}>{password.value}</div>
            <Button size="sm" iconLeft={Copy} onClick={() => navigator.clipboard?.writeText(password.value).then(() => toast.success("Copied."))}>Copy</Button>
          </div>
        )}
      </Modal>
    </Page>
  );
};

export default StaffPage;
