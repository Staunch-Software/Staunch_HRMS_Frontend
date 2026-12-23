// Settings > Approval Workflow: approval chain per request type, the
// no-manager fallback and payroll-run maker-checker.
import React, { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Alert, Button, Card, FormField, Grid, Page, PageHeader, RadioGroup, Select, Skeleton, Toggle, useToast } from "../../../ui";
import { leaveApiService } from "../../../services/leaveApiService";
import styles from "./ApprovalWorkflow.module.css";

const CHAIN_OPTIONS = [
  { value: "MANAGER_HR", label: "Manager, then HR" },
  { value: "HR_ONLY", label: "HR only" },
  { value: "MANAGER_ONLY", label: "Manager only" },
];

const REQUEST_TYPES = [
  { field: "leave_chain", label: "Leave", help: "Leave applications from the employee portal." },
  { field: "permission_chain", label: "Permission", help: "Short permissions for late arrival or early leaving." },
  { field: "wfh_chain", label: "Work from home", help: "WFH requests from the employee portal." },
  { field: "regularization_chain", label: "Missed punch", help: "Attendance corrections for a missing IN or OUT punch." },
];

const FALLBACK_OPTIONS = [
  { value: "HR", label: "Send to HR", description: "The request skips the manager step." },
  {
    value: "REPORTING_MANAGER",
    label: "Send to the reporting manager",
    description: "Used when the employee's reporting manager is active and has a login; otherwise HR.",
  },
];

const ApprovalWorkflowContent = () => {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    leaveApiService.hr
      .approvalSettings()
      .then((data) => {
        setForm(data);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load the approval settings."));
  }, []);

  useEffect(load, [load]);

  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const { updated_at: _ignored, ...payload } = form;
      setForm(await leaveApiService.hr.saveApprovalSettings(payload));
      toast.success("Approval workflow saved.");
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Approval Workflow"
        subtitle="Who approves employee requests, and whether a payroll run needs a second HR user to approve it."
        actions={form && <Button variant="primary" iconLeft={Save} loading={saving} onClick={save}>Save</Button>}
      />
      {error && <Alert tone="danger" title="Something went wrong" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      {!form && !error && <Skeleton variant="rect" height={320} radius={14} />}
      {form && (
        <>
          <Card title="Request approvals"
            subtitle="Choose who reviews each type of request. The steps below reflect your selections.">
            <Grid min={240}>
              {REQUEST_TYPES.map((t) => (
                <div key={t.field} className={styles.request}>
                  <FormField label={t.label} help={t.help}>
                    <Select options={CHAIN_OPTIONS} value={form[t.field]} isSearchable={false}
                      onChange={(v) => v && set(t.field)(v)} />
                  </FormField>
                  <div className={styles.chain} aria-label={t.label + " approval order"}>
                    <span>Employee</span>
                    {form[t.field] !== "HR_ONLY" && <span>Manager</span>}
                    {form[t.field] !== "MANAGER_ONLY" && <span>HR</span>}
                  </div>
                </div>
              ))}
            </Grid>
            <p className={styles.note}>
              The department manager reviews requests first when both steps are enabled. If the manager is
              unavailable, the fallback rule below applies.
            </p>
          </Card>
          <Card title="When the department has no eligible manager">
            <RadioGroup value={form.no_manager_fallback} onChange={set("no_manager_fallback")} options={FALLBACK_OPTIONS}
              variant="cards" />
          </Card>
          <Card title="Payroll run approval">
            <Toggle checked={!!form.payroll_maker_checker} onChange={set("payroll_maker_checker")}
              label="Maker-checker"
              description="A calculated run must be submitted for approval, and only a different HR user can approve it." />
          </Card>
        </>
      )}
    </Page>
  );
};

export default ApprovalWorkflowContent;
