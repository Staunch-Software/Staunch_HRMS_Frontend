// Settings > Email > Sender mailboxes: extra mailboxes of this company that HR
// may send announcements and one-to-one messages from, each with a test.
import React, { useCallback, useEffect, useState } from "react";
import { Mail, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, FormField, Modal, TextInput, Toggle, useToast } from "../../../ui";
import { emailApiService } from "../../../services/emailApiService";
import emailStyles from "./EmailSettings.module.css";

const EMPTY = { address: "", display_name: "", use_for_direct: false };

const PermissionHelp = ({ authMode }) =>
  authMode === "OAUTH2" ? (
    <Alert tone="info" title="Microsoft 365 permission">
      HRMS signs in to each mailbox with your Microsoft app. In Exchange Online PowerShell, give the app access to
      every mailbox you add: Add-MailboxPermission -Identity &lt;mailbox&gt; -User &lt;app service principal
      ID&gt; -AccessRights FullAccess. Then use Test to check it.
    </Alert>
  ) : (
    <Alert tone="info" title="Microsoft 365 permission">
      HRMS signs in as the SMTP username above and sends as these mailboxes. In the Microsoft 365 admin center, give
      that user Send as permission on each mailbox (Teams &amp; groups or Users &gt; the mailbox &gt; Mailbox
      permissions &gt; Send as). Then use Test to check it.
    </Alert>
  );

const SenderMailboxes = ({ disabled }) => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [testing, setTesting] = useState(null);
  const [testTo, setTestTo] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await emailApiService.listSenders());
    } catch (err) {
      setError(err.message || "Could not load the sender mailboxes.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const open = (row) => {
    setForm(row ? { address: row.address, display_name: row.display_name, use_for_direct: row.use_for_direct } : EMPTY);
    setEditing(row || "new");
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, address: form.address.trim(), display_name: form.display_name.trim() };
      setData(editing === "new" ? await emailApiService.addSender(payload) : await emailApiService.updateSender(editing.id, payload));
      setEditing(null);
      toast.success(editing === "new" ? "Sender mailbox added." : "Sender mailbox saved.");
    } catch (err) {
      toast.error(err.message || "Could not save the sender mailbox.", "Not saved");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await emailApiService.deleteSender(removing.id);
      setRemoving(null);
      toast.success("Sender mailbox removed.");
      load();
    } catch (err) {
      toast.error(err.message || "Could not remove the sender mailbox.", "Not removed");
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTestBusy(true);
    setTestResult(null);
    try {
      setTestResult(await emailApiService.testSender(testing.id, testTo.trim()));
    } catch (err) {
      setTestResult({ ok: false, message: err.message || "The test email could not be sent." });
    } finally {
      setTestBusy(false);
    }
  };

  if (error) {
    return (
      <Alert tone="danger" title="Sender mailboxes could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
        {error}
      </Alert>
    );
  }

  const rows = data?.senders || [];
  const direct = rows.find((r) => r.use_for_direct);
  const full = data && rows.length >= data.max_senders;
  const columns = [
    {
      key: "address", header: "Mailbox", minWidth: 220,
      render: (row) => (
        <div className={emailStyles.subject}>
          <span>{row.display_name}</span>
          <span className={emailStyles.meta}>{row.address}{row.queued ? ` · ${row.queued} waiting to send` : ""}</span>
        </div>
      ),
    },
    {
      key: "use_for_direct", header: "Used for",
      render: (row) => (row.use_for_direct ? <Badge tone="primary" size="sm">One-to-one messages</Badge> : <Badge tone="neutral" size="sm">Announcements</Badge>),
    },
  ];

  return (
    <Card
      title="Sender mailboxes"
      subtitle={data?.main ? `Automatic emails always come from ${data.main.address}. Add other mailboxes HR may send from.`
        : "Add other mailboxes HR may send announcements and messages from."}
      actions={<Button size="sm" iconLeft={Plus} onClick={() => open(null)} disabled={disabled || full || !data}>Add mailbox</Button>}
    >
      {data && <PermissionHelp authMode={data.auth_mode} />}
      <p className={emailStyles.meta}>
        One-to-one messages come from {direct ? `${direct.display_name} (${direct.address})` : "the main mailbox"}.
        {disabled ? " Save your email settings first." : ""}
      </p>
      <DataTable
        columns={columns}
        rows={rows}
        loading={!data}
        rowActions={(row) => (
          <>
            <Button size="sm" variant="ghost" iconLeft={Send} disabled={disabled}
              onClick={() => { setTestResult(null); setTestTo(""); setTesting(row); }}>Test</Button>
            <Button size="sm" variant="ghost" iconLeft={Pencil} disabled={disabled} onClick={() => open(row)}>Edit</Button>
            <Button size="sm" variant="ghost" iconLeft={Trash2} disabled={disabled} onClick={() => setRemoving(row)}>Remove</Button>
          </>
        )}
        emptyState={{ icon: Mail, title: "No other mailboxes", text: "Everything is sent from the main mailbox." }}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        size="sm"
        title={editing === "new" ? "Add sender mailbox" : "Edit sender mailbox"}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" loading={saving} disabled={!form.address.trim() || !form.display_name.trim()} onClick={save}>Save</Button>
          </>
        }
      >
        <FormField label="Mailbox address" required help="A mailbox of your company in Microsoft 365, e.g. hr@yourcompany.com">
          <TextInput data-autofocus type="email" value={form.address} maxLength={255}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        </FormField>
        <FormField label="Display name" required help="Shown to employees as the sender, e.g. HR Department">
          <TextInput value={form.display_name} maxLength={150}
            onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))} />
        </FormField>
        <Toggle checked={form.use_for_direct} onChange={(v) => setForm((f) => ({ ...f, use_for_direct: v }))}
          label="Use for one-to-one messages"
          description="HR messages to a single employee come from this mailbox. Only one mailbox can have this." />
      </Modal>

      <Modal
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        size="sm"
        title="Remove sender mailbox"
        footer={
          <>
            <Button onClick={() => setRemoving(null)}>Cancel</Button>
            <Button variant="danger" loading={saving} onClick={remove}>Remove</Button>
          </>
        }
      >
        {removing && (
          <p>
            HR will no longer be able to send from {removing.address}.
            {removing.use_for_direct ? " One-to-one messages will come from the main mailbox." : ""}
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(testing)}
        onClose={() => setTesting(null)}
        size="sm"
        title="Send a test email"
        subtitle={testing ? `From ${testing.address}` : ""}
        footer={
          <>
            <Button onClick={() => setTesting(null)}>Close</Button>
            <Button variant="primary" iconLeft={Send} loading={testBusy} disabled={!testTo.trim()} onClick={sendTest}>Send</Button>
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
    </Card>
  );
};

export default SenderMailboxes;
