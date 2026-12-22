import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send } from "lucide-react";
import styles from "../BankChange/BankChange.module.css";
import {
  Alert, Button, Card, FormField, Page, PageHeader, Select, Skeleton, Textarea, TextInput, useToast,
} from "../../ui";
import { FormGrid, FullRow } from "../Shared/FormLayout";
import useConfirm from "../Shared/useConfirm";
import useLoader from "../Resignation/useLoader";
import FileDropZone from "../Pages/Payroll/FileDropZone";
import { BankDetails } from "../BankChange/BankChangeShared";
import {
  DOCUMENT_ACCEPT, DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, bankChangeApiService,
} from "../../services/bankChangeApiService";

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const NAME_RE = /^[A-Za-z][A-Za-z .'-]*$/;
const TEXT_RE = /^[A-Za-z0-9][A-Za-z0-9 .,&'()/-]*$/;
const ACCOUNT_RE = /^[0-9]{9,18}$/;
const FILE_RE = /\.(pdf|jpe?g|png)$/i;

const EMPTY = {
  account_holder_name: "", bank_name: "", account_number: "", confirm_account_number: "", ifsc_code: "",
  branch_name: "", document_type: "", employee_remarks: "",
};

const validate = (v, file) => {
  const errors = {};
  const name = v.account_holder_name.trim();
  if (!name) errors.account_holder_name = "Enter the account holder name";
  else if (name.length < 2 || !NAME_RE.test(name)) errors.account_holder_name = "Use letters, spaces, dots, hyphens and apostrophes only";
  const bank = v.bank_name.trim();
  if (!bank) errors.bank_name = "Enter the bank name";
  else if (bank.length < 2 || !TEXT_RE.test(bank)) errors.bank_name = "Enter a valid bank name";
  const branch = v.branch_name.trim();
  if (!branch) errors.branch_name = "Enter the branch name";
  else if (branch.length < 2 || !TEXT_RE.test(branch)) errors.branch_name = "Enter a valid branch name";
  if (!v.account_number) errors.account_number = "Enter the account number";
  else if (!ACCOUNT_RE.test(v.account_number)) errors.account_number = "Account number must be 9 to 18 digits";
  if (!v.confirm_account_number) errors.confirm_account_number = "Confirm the account number";
  else if (v.confirm_account_number !== v.account_number) errors.confirm_account_number = "Account numbers do not match";
  if (!v.ifsc_code) errors.ifsc_code = "Enter the IFSC code";
  else if (!IFSC_RE.test(v.ifsc_code)) errors.ifsc_code = "IFSC format is 4 letters, a zero, then 6 letters or digits (SBIN0001234)";
  if (!v.document_type) errors.document_type = "Choose the document type";
  if (!file) errors.file = "Upload a cancelled cheque, bank passbook or bank statement";
  else if (!FILE_RE.test(file.name)) errors.file = "Only PDF, JPG or PNG files are allowed";
  else if (file.size > MAX_DOCUMENT_BYTES) errors.file = "The document must be 5 MB or smaller";
  else if (file.size === 0) errors.file = "The selected file is empty";
  return errors;
};

const BankChangePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const load = useCallback(() => bankChangeApiService.me.bankDetails(), []);
  const { data: info, loading, error, reload } = useLoader(load, "Could not load your bank details.");

  const [values, setValues] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const errors = validate(values, file);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const show = (key) => (tried ? errors[key] : undefined);
  const blockPaste = (e) => e.preventDefault();

  const submit = async () => {
    setTried(true);
    setSubmitError("");
    if (Object.keys(errors).length) return;
    const ok = await confirm({
      title: "Submit bank account change request?",
      message: "Your request goes to HR for verification. Your current bank details stay unchanged until HR approves it.",
      confirmLabel: "Submit request",
    });
    if (!ok) return;
    setSaving(true);
    try {
      await bankChangeApiService.me.create({
        ...values,
        account_holder_name: values.account_holder_name.trim(),
        bank_name: values.bank_name.trim(),
        branch_name: values.branch_name.trim(),
        employee_remarks: values.employee_remarks.trim(),
      }, file);
      toast.success("Your bank account change request has been submitted to HR.");
      navigate("/portal/bank-change-requests");
    } catch (err) {
      setSubmitError(err.message || "Could not submit your request.");
      setSaving(false);
    }
  };

  const blocked = Boolean(info?.pending_request_id);

  return (
    <Page>
      <PageHeader
        subtitle="Request a change to the bank account your salary is paid into. HR verifies your document before the change is made."
        actions={<Button to="/portal/bank-change-requests">My bank change requests</Button>}
      />
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && <Card><Skeleton lines={8} /></Card>}
      {info && (
        <Card title="Current bank account" subtitle="Read-only. It changes only after HR approves a request.">
          {info.has_bank_account
            ? <BankDetails bank={info.bank_account} columns={3} />
            : <p className={styles.remarks}>No bank account is on file for you yet. Submit the details below and HR will add them.</p>}
        </Card>
      )}
      {blocked && (
        <Alert tone="warning" title="You already have a request awaiting HR approval"
          action={<Button size="sm" to="/portal/bank-change-requests">View request</Button>}>
          Request {info.pending_request_no} is with HR. You can submit another one after it is approved or rejected.
        </Alert>
      )}
      {info && !blocked && (
        <>
          <Card title="New bank details" subtitle="Enter the account you want your salary credited to.">
            <FormGrid>
              {submitError && <FullRow><Alert tone="danger">{submitError}</Alert></FullRow>}
              <FormField label="Account holder name" required error={show("account_holder_name")}>
                <TextInput value={values.account_holder_name} maxLength={150} autoComplete="off" onChange={set("account_holder_name")} />
              </FormField>
              <FormField label="Bank name" required error={show("bank_name")}>
                <TextInput value={values.bank_name} maxLength={150} autoComplete="off" onChange={set("bank_name")} />
              </FormField>
              <FormField label="Account number" required error={show("account_number")}>
                <TextInput value={values.account_number} inputMode="numeric" maxLength={18} autoComplete="off"
                  onChange={(e) => setValues((v) => ({ ...v, account_number: e.target.value.replace(/\D/g, "") }))} />
              </FormField>
              <FormField label="Confirm account number" required error={show("confirm_account_number")}
                help="Type it again; pasting is turned off to catch typing mistakes.">
                <TextInput value={values.confirm_account_number} inputMode="numeric" maxLength={18} autoComplete="off"
                  onPaste={blockPaste} onDrop={blockPaste}
                  onChange={(e) => setValues((v) => ({ ...v, confirm_account_number: e.target.value.replace(/\D/g, "") }))} />
              </FormField>
              <FormField label="IFSC code" required error={show("ifsc_code")}>
                <TextInput value={values.ifsc_code} maxLength={11} autoComplete="off" placeholder="SBIN0001234"
                  onChange={(e) => setValues((v) => ({ ...v, ifsc_code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") }))} />
              </FormField>
              <FormField label="Branch name" required error={show("branch_name")}>
                <TextInput value={values.branch_name} maxLength={150} autoComplete="off" onChange={set("branch_name")} />
              </FormField>
              <FullRow>
                <FormField label="Additional remarks" optional>
                  <Textarea rows={2} maxLength={1000} value={values.employee_remarks} onChange={set("employee_remarks")} />
                </FormField>
              </FullRow>
            </FormGrid>
          </Card>
          <Card title="Supporting document" subtitle="HR uses it to verify the account. It is stored encrypted and only HR can view it.">
            <FormGrid>
              <FormField label="Document type" required error={show("document_type")}>
                <Select options={DOCUMENT_TYPES} value={values.document_type || null} placeholder="Select document type"
                  onChange={(value) => setValues((v) => ({ ...v, document_type: value || "" }))} />
              </FormField>
              <FullRow>
                <FormField label="Document" required error={show("file")} htmlFor="bank-proof-file"
                  help="PDF, JPG or PNG, up to 5 MB.">
                  <FileDropZone id="bank-proof-file" file={file} onFile={setFile} accept={DOCUMENT_ACCEPT}
                    prompt="Drag & drop the document here, or click to choose a file" hint="PDF, JPG or PNG, up to 5 MB" />
                </FormField>
              </FullRow>
            </FormGrid>
          </Card>
          <div className={styles.actions}>
            <Button variant="primary" iconLeft={Send} loading={saving} onClick={submit}>Submit request</Button>
            <Button to="/portal/bank-change-requests" disabled={saving}>Cancel</Button>
          </div>
        </>
      )}
      {confirmDialog}
    </Page>
  );
};

export default BankChangePage;
