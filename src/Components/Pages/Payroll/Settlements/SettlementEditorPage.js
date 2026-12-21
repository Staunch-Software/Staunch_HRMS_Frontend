import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Ban, Calculator, CheckCircle2, ChevronDown, Download, FileSpreadsheet, FileText, MoreHorizontal, Save, Send, Wallet } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  Dropdown,
  FormField,
  KeyValue,
  Page,
  PageHeader,
  Select,
  Skeleton,
  StatusPill,
  formatDate,
  useToast,
} from "../../../../ui";
import useConfirm from "../../../Shared/useConfirm";
import { finalSettlementApiService as api } from "../../../../services/finalSettlementApiService";
import useEmployeeOptions from "../useEmployeeOptions";
import NoteConfirmModal from "../Advances/NoteConfirmModal";
import SettlementInputsForm from "./SettlementInputsForm";
import SettlementBreakdown from "./SettlementBreakdown";
import { AddLineModal, ApproveModal, MarkPaidModal } from "./SettlementModals";
import { EDITABLE, blankForm, formFromDefaults, formFromSettlement, formatDateTime, sameForm, toInput } from "./settlementUtils";
import styles from "./Settlements.module.css";

const LIST_PATH = "/app/payroll/final-settlements";

const byAt = (by, at) => [by, formatDateTime(at)].filter(Boolean).join(" · ");

const SettlementEditorPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const { options, loading: employeesLoading } = useEmployeeOptions();

  const [settlement, setSettlement] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [savedForm, setSavedForm] = useState(null);
  const [defaults, setDefaults] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState("");
  const [modal, setModal] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [tried, setTried] = useState(false);
  const loadedId = useRef(null);
  const previewSeq = useRef(0);

  const apply = useCallback((s) => {
    loadedId.current = s.id;
    const f = formFromSettlement(s);
    setSettlement(s);
    setForm(f);
    setSavedForm(f);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      apply(await api.get(id));
    } catch (err) {
      setLoadError(err.message || "Could not load the settlement.");
    } finally {
      setLoading(false);
    }
  }, [id, apply]);

  useEffect(() => {
    if (id) {
      if (loadedId.current !== Number(id)) load();
      return;
    }
    if (loadedId.current !== null) {
      loadedId.current = null;
      setSettlement(null);
      setSavedForm(null);
      setForm(blankForm());
      setDefaults(null);
      setPreview(null);
    }
    setLoading(false);
  }, [id, load]);

  const runPreview = useCallback(async (f) => {
    const seq = ++previewSeq.current;
    setPreviewing(true);
    setPreviewError("");
    try {
      const result = await api.preview(toInput(f));
      if (seq === previewSeq.current) setPreview(result);
    } catch (err) {
      if (seq === previewSeq.current) setPreviewError(err.message || "Could not calculate the settlement.");
    } finally {
      if (seq === previewSeq.current) setPreviewing(false);
    }
  }, []);

  const blockedByOpen = isNew && Boolean(defaults?.open_settlement_id);

  useEffect(() => {
    if (!isNew || !form.employeeId || !form.lastWorkingDay || blockedByOpen) return undefined;
    const timer = setTimeout(() => runPreview(form), 700);
    return () => clearTimeout(timer);
  }, [isNew, form, blockedByOpen, runPreview]);

  const pickEmployee = async (employeeId) => {
    previewSeq.current += 1;
    setPreview(null);
    setPreviewError("");
    setPreviewing(false);
    setDefaults(null);
    setTried(false);
    setForm({ ...blankForm(), employeeId });
    if (!employeeId) return;
    try {
      const d = await api.employeeDefaults(employeeId);
      setDefaults(d);
      setForm(formFromDefaults(d));
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not load the employee's details");
    }
  };

  // /new?employee_id=... (from Resignation Management) behaves like choosing the employee in the dropdown.
  const presetEmployeeId = Number(searchParams.get("employee_id")) || null;
  const pickRef = useRef(pickEmployee);
  pickRef.current = pickEmployee;
  const presetApplied = useRef(null);
  useEffect(() => {
    if (!isNew || !presetEmployeeId || presetApplied.current === presetEmployeeId) return;
    presetApplied.current = presetEmployeeId;
    pickRef.current(presetEmployeeId);
  }, [isNew, presetEmployeeId]);

  const status = settlement?.status ?? null;
  const editable = EDITABLE.includes(status);
  const dirty = Boolean(savedForm) && !sameForm(form, savedForm);
  const errors = {
    lastWorkingDay: !form.lastWorkingDay && "Enter the last working day",
    waiverReason: form.waived && !form.waiverReason.trim() && "Enter why the recovery is waived",
  };
  const shownErrors = tried
    ? { lastWorkingDay: errors.lastWorkingDay || undefined, waiverReason: errors.waiverReason || undefined }
    : {};
  const valid = () => {
    setTried(true);
    return !errors.lastWorkingDay && !errors.waiverReason;
  };

  const act = async (name, fn, success, failTitle) => {
    setBusy(name);
    setActionError("");
    try {
      const result = await fn();
      if (result) apply(result);
      if (success) toast.success(success);
      return result;
    } catch (err) {
      const message = err.message || "Please try again.";
      if (err.status === 403 || err.status === 409) setActionError(message);
      toast.error(message, failTitle);
      return null;
    } finally {
      setBusy("");
    }
  };

  const saveNew = async () => {
    if (!form.employeeId || !valid()) return;
    setBusy("save");
    setActionError("");
    try {
      const created = await api.create(toInput(form));
      apply(created);
      toast.success(`Settlement #${created.id} saved as draft.`);
      navigate(`${LIST_PATH}/${created.id}`, { replace: true });
    } catch (err) {
      setActionError(err.message || "Could not save the settlement.");
      toast.error(err.message || "Please try again.", "Could not save");
    } finally {
      setBusy("");
    }
  };

  const saveExisting = () => {
    if (!valid()) return Promise.resolve(null);
    return act("save", () => api.update(settlement.id, toInput(form, { withEmployee: false })), "Saved and recalculated.", "Could not save");
  };

  const ensureSaved = async () => (dirty ? saveExisting() : settlement);

  const recalculate = async () => {
    if (status === "PENDING_APPROVAL") {
      const ok = await confirm({
        title: "Send back to draft?",
        message: "Recalculating or saving changes returns the settlement to Draft. It must be submitted for approval again.",
        confirmLabel: dirty ? "Save and recalculate" : "Recalculate",
      });
      if (!ok) return;
    }
    if (dirty) await saveExisting();
    else await act("recalc", () => api.recalculate(settlement.id), "Settlement recalculated.", "Could not recalculate");
  };

  const submit = async () => {
    const saved = await ensureSaved();
    if (!saved) return;
    await act("submit", () => api.submit(saved.id), "Submitted for approval.", "Could not submit");
  };

  const approve = async () => {
    const saved = await ensureSaved();
    if (!saved) return;
    const result = await act("approve", () => api.approve(saved.id), "Settlement approved.", "Could not approve");
    if (result) setModal(null);
  };

  const markPaid = async (body) => {
    const result = await act("paid", () => api.markPaid(settlement.id, body), "Settlement marked as paid.", "Could not mark paid");
    if (result) setModal(null);
  };

  const cancelSettlement = async (reason) => {
    const result = await act("cancel", () => api.cancel(settlement.id, reason), "Settlement cancelled.", "Could not cancel");
    if (result) setModal(null);
  };

  const addLine = async (body) => {
    const result = await act("line", () => api.addManualLine(settlement.id, body), "Line added.", "Could not add the line");
    if (result) setModal(null);
  };

  const removeLine = async (line) => {
    const ok = await confirm({
      title: "Remove this line?",
      message: `"${line.label}" will be removed and the totals recalculated.`,
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    setRemovingId(line.id);
    await act("remove", () => api.removeManualLine(settlement.id, line.id), "Line removed.", "Could not remove the line");
    setRemovingId(null);
  };

  const download = async (kind) => {
    try {
      const code = settlement.employee?.code;
      if (kind === "pdf") await api.downloadPdf(settlement.id, code);
      else await api.downloadExcel(settlement.id, code);
    } catch (err) {
      toast.error(err.message || "Please try again.", "Download failed");
    }
  };

  const downloadItems = [
    { label: "Download PDF", icon: FileText, onClick: () => download("pdf") },
    { label: "Download Excel", icon: FileSpreadsheet, onClick: () => download("xlsx") },
  ];

  const renderActions = () => {
    if (isNew) {
      return (
        <>
          <Button
            iconLeft={Calculator}
            loading={previewing}
            disabled={!form.employeeId || blockedByOpen}
            onClick={() => valid() && runPreview(form)}
          >
            Preview
          </Button>
          <Button variant="primary" iconLeft={Save} loading={busy === "save"} disabled={!form.employeeId || blockedByOpen} onClick={saveNew}>
            Save draft
          </Button>
        </>
      );
    }
    if (!settlement) return null;
    const anyBusy = Boolean(busy);
    if (status === "DRAFT" || status === "PENDING_APPROVAL") {
      return (
        <>
          <Dropdown
            trigger={<Button iconRight={MoreHorizontal}>More</Button>}
            items={[
              ...downloadItems,
              { divider: true },
              { label: "Cancel settlement", icon: Ban, danger: true, onClick: () => setModal("cancel") },
            ]}
          />
          <Button iconLeft={dirty ? Save : Calculator} loading={busy === "save" || busy === "recalc"} disabled={anyBusy} onClick={recalculate}>
            {dirty ? "Save and recalculate" : "Recalculate"}
          </Button>
          {status === "DRAFT" && !settlement.maker_checker && (
            <Button iconLeft={CheckCircle2} disabled={anyBusy} onClick={() => setModal("approve")}>
              Approve
            </Button>
          )}
          {status === "DRAFT" ? (
            <Button variant="primary" iconLeft={Send} loading={busy === "submit"} disabled={anyBusy} onClick={submit}>
              Submit for approval
            </Button>
          ) : (
            <Button variant="primary" iconLeft={CheckCircle2} disabled={anyBusy} onClick={() => setModal("approve")}>
              Approve
            </Button>
          )}
        </>
      );
    }
    return (
      <>
        <Dropdown trigger={<Button iconLeft={Download} iconRight={ChevronDown}>Download</Button>} items={downloadItems} />
        {status === "APPROVED" && (
          <Button variant="primary" iconLeft={Wallet} onClick={() => setModal("paid")}>
            Mark paid
          </Button>
        )}
      </>
    );
  };

  const employee = settlement?.employee;
  const title = isNew ? "New final settlement" : `Final settlement #${id}`;
  const subtitle = employee
    ? `${employee.name} (${employee.code})${employee.department ? ` · ${employee.department}` : ""}`
    : isNew
      ? "Pick the employee, check the dates and notice, then review the calculated settlement."
      : undefined;
  const displayed = isNew ? preview : settlement;
  const lineHint = isNew
    ? "Save the draft first to add manual lines."
    : dirty
      ? "Save your changes first."
      : "Manual lines can be added only while the settlement is a draft.";

  if (!isNew && loading && !settlement) {
    return (
      <Page>
        <PageHeader title={title} breadcrumbs={[{ label: "Final Settlements", to: LIST_PATH }, { label: `#${id}` }]} />
        <Card>
          <Skeleton lines={10} />
        </Card>
      </Page>
    );
  }

  if (loadError && !settlement) {
    return (
      <Page>
        <PageHeader title={title} breadcrumbs={[{ label: "Final Settlements", to: LIST_PATH }, { label: `#${id}` }]} />
        <Alert tone="danger" title="Could not load the settlement" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {loadError}
        </Alert>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={[{ label: "Final Settlements", to: LIST_PATH }, { label: isNew ? "New" : `#${id}` }]}
        actions={renderActions()}
      >
        {status && <StatusPill status={status} />}
      </PageHeader>

      {actionError && (
        <Alert tone="danger" onClose={() => setActionError("")}>
          {actionError}
        </Alert>
      )}

      <Card title="1. Employee">
        {isNew ? (
          <div className={styles.stack}>
            <FormField label="Employee" required>
              <Select
                options={options}
                value={form.employeeId}
                onChange={pickEmployee}
                isLoading={employeesLoading}
                placeholder="Search by name or code"
                isClearable
              />
            </FormField>
            {defaults && (
              <KeyValue
                columns={3}
                items={[
                  { label: "Code", value: defaults.employee_code },
                  { label: "Date of joining", value: formatDate(defaults.date_of_joining) },
                  { label: "Status", value: defaults.status && <StatusPill status={defaults.status} size="sm" /> },
                  { label: "Pay group", value: defaults.pay_group_code },
                  { label: "Notice started", value: formatDate(defaults.notice_start_date) },
                  { label: "Date of leaving", value: formatDate(defaults.date_of_leaving) },
                ]}
              />
            )}
            {blockedByOpen && (
              <Alert
                tone="warning"
                title="This employee already has an open settlement"
                action={
                  <Button size="sm" variant="primary" to={`${LIST_PATH}/${defaults.open_settlement_id}`}>
                    Open settlement #{defaults.open_settlement_id}
                  </Button>
                }
              >
                Continue with that settlement, or cancel it before starting a new one.
              </Alert>
            )}
          </div>
        ) : (
          employee && (
            <KeyValue
              columns={3}
              items={[
                { label: "Employee", value: `${employee.name} (${employee.code})` },
                { label: "Department", value: employee.department },
                { label: "Designation", value: employee.designation },
                { label: "Date of joining", value: formatDate(employee.date_of_joining) },
                { label: "Pay group", value: employee.pay_group_code },
                { label: "Status", value: employee.status && <StatusPill status={employee.status} size="sm" /> },
              ]}
            />
          )
        )}
      </Card>

      {form.employeeId && !blockedByOpen && (
        <Card title="2. Dates and notice" subtitle={editable ? undefined : "Locked after approval."}>
          <div className={styles.stack}>
            <SettlementInputsForm form={form} onChange={setForm} disabled={!editable} errors={shownErrors} />
            {!isNew && dirty && (
              <Alert tone={status === "PENDING_APPROVAL" ? "warning" : "info"}>
                {status === "PENDING_APPROVAL"
                  ? "You have unsaved changes. Saving recalculates the settlement and returns it to Draft."
                  : "You have unsaved changes. Save and recalculate to update the amounts below."}
              </Alert>
            )}
          </div>
        </Card>
      )}

      {isNew && previewError && (
        <Alert tone="danger" title="Could not calculate the settlement">
          {previewError}
        </Alert>
      )}
      {isNew && previewing && !preview && (
        <Card>
          <Skeleton lines={6} />
        </Card>
      )}
      {displayed && !blockedByOpen && (
        <SettlementBreakdown
          settlement={displayed}
          canEditLines={!isNew && status === "DRAFT" && !dirty}
          addLineHint={lineHint}
          onAddLine={isNew || status === "DRAFT" ? () => setModal("line") : undefined}
          onRemoveLine={removeLine}
          removingId={removingId}
        />
      )}

      {settlement && (
        <Card title="Status and audit">
          <KeyValue
            columns={3}
            items={[
              { label: "Status", value: <StatusPill status={status} /> },
              { label: "Calculated", value: byAt(settlement.calculated_by, settlement.calculated_at) },
              { label: "Submitted", value: byAt(settlement.submitted_by, settlement.submitted_at) },
              { label: "Approved", value: byAt(settlement.approved_by, settlement.approved_at) },
              {
                label: "Paid",
                value: settlement.paid_on
                  ? `${formatDate(settlement.paid_on)}${settlement.payment_reference ? ` · Ref ${settlement.payment_reference}` : ""}`
                  : "",
              },
              settlement.cancelled_at && { label: "Cancelled", value: byAt(settlement.cancelled_by, settlement.cancelled_at) },
              { label: "Created", value: formatDateTime(settlement.created_at) },
              {
                label: "Maker-checker",
                value: settlement.maker_checker ? "On: a different user must approve" : "Off",
              },
            ]}
          />
        </Card>
      )}

      <ApproveModal
        open={modal === "approve"}
        busy={busy === "approve" || busy === "save"}
        settlement={settlement}
        onConfirm={approve}
        onClose={() => setModal(null)}
      />
      <MarkPaidModal open={modal === "paid"} busy={busy === "paid"} onSubmit={markPaid} onClose={() => setModal(null)} />
      <AddLineModal open={modal === "line"} busy={busy === "line"} onSubmit={addLine} onClose={() => setModal(null)} />
      <NoteConfirmModal
        open={modal === "cancel"}
        title="Cancel this settlement?"
        message="The settlement is cancelled and kept for the record. The employee is not changed."
        noteLabel="Reason"
        confirmLabel="Cancel settlement"
        danger
        busy={busy === "cancel"}
        onConfirm={cancelSettlement}
        onClose={() => setModal(null)}
      />
      {confirmDialog}
    </Page>
  );
};

export default SettlementEditorPage;
