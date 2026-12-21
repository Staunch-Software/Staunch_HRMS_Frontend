// Settings > Recruitment > Team & Approvals: switch Recruitment on and choose
// its departments, approvers and team. Replaces the server setup command.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, ExternalLink } from "lucide-react";
import {
  Alert, Badge, Button, Card, EmptyState, FormField, Page, PageHeader, Select, Skeleton, TextInput, Toggle,
  useToast,
} from "../../../ui";
import { FormGrid, FullRow, StickyActions } from "../../Shared/FormLayout";
import { apiGet, apiPutJson } from "../../../services/apiClient";
import { refreshRecruitmentRoles } from "../../../services/recruitmentAccess";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const blank = (data) => ({
  slug: data.suggested_slug || "",
  name: data.suggested_name || "",
  enabled: true,
  departments: [],
  hr_approver_id: data.current_user_id ?? null,
  manager_approver_id: null,
  finance_approver_id: null,
  recruiters: [],
  managers: [],
  interviewers: [],
});

const fromCompany = (company) => ({
  slug: company.slug,
  name: company.name,
  enabled: company.enabled,
  departments: [],
  hr_approver_id: company.hr_approver_id,
  manager_approver_id: company.manager_approver_id,
  finance_approver_id: company.finance_approver_id,
  recruiters: company.recruiters,
  managers: company.managers,
  interviewers: company.interviewers,
});

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const RecruitmentSetupContent = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [slug, setSlug] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  const company = useMemo(
    () => (data && slug ? data.companies.find((c) => c.slug === slug) || null : null),
    [data, slug]
  );
  const initial = useMemo(() => (data ? (company ? fromCompany(company) : blank(data)) : null), [data, company]);

  const apply = useCallback((result, keep) => {
    setData(result);
    const chosen = result.companies.find((c) => c.slug === keep) || result.companies[0] || null;
    setSlug(chosen ? chosen.slug : null);
    setForm(chosen ? fromCompany(chosen) : blank(result));
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      apply(await apiGet("/recruitment-setup"), slug);
    } catch (err) {
      setError(err.message || "Could not load the Recruitment setup.");
    }
  }, [apply, slug]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const users = useMemo(() => data?.users || [], [data]);
  const label = (u) => (u.name === u.username ? u.username : `${u.name} (${u.username})`);
  const hrOptions = useMemo(() => users.filter((u) => u.is_hr).map((u) => ({ value: u.id, label: label(u) })), [users]);
  const employeeOptions = useMemo(
    () => users.filter((u) => u.has_employee).map((u) => ({ value: u.id, label: label(u) })),
    [users]
  );
  const anyOptions = useMemo(() => users.map((u) => ({ value: u.id, label: label(u) })), [users]);
  const owned = useMemo(
    () => (data?.departments || []).filter((d) => company && company.departments.includes(d.id)),
    [data, company]
  );
  const departmentOptions = useMemo(
    () => (data?.departments || []).filter((d) => !d.other_company).filter((d) => !owned.some((o) => o.id === d.id))
      .map((d) => ({ value: d.id, label: d.name })),
    [data, owned]
  );
  const takenElsewhere = useMemo(
    () => (data?.departments || []).filter((d) => d.other_company && !(company && company.departments.includes(d.id))),
    [data, company]
  );

  if (!data || !form) {
    return (
      <Page>
        {error ? (
          <Alert tone="danger" title="Recruitment setup could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
            {error}
          </Alert>
        ) : (
          <Skeleton height={320} />
        )}
      </Page>
    );
  }

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const editable = !company || company.can_edit;
  const dirty = !same(form, initial);
  const creating = !company;
  const slugValid = SLUG.test(form.slug) && form.slug.length <= 80;
  const noDepartments = (data.departments || []).length === 0;

  const save = async (override = {}) => {
    const body = { ...form, ...override };
    if (body.enabled) {
      if (!body.name.trim()) return toast.error("Enter the company name shown on the careers page.", "Not saved");
      if (creating && !slugValid) {
        return toast.error("Use lowercase letters, numbers and single hyphens for the careers address.", "Not saved");
      }
      if (!body.hr_approver_id) return toast.error("Choose the HR approver.", "Not saved");
      if (creating && body.departments.length === 0) {
        return toast.error("Choose at least one department that hires through Recruitment.", "Not saved");
      }
    }
    setSaving(true);
    try {
      const { slug: target, ...payload } = body;
      const result = await apiPutJson(`/recruitment-setup/${encodeURIComponent(target)}`, payload);
      apply(result, target);
      await refreshRecruitmentRoles();
      toast.success(
        !body.enabled ? "Recruitment is switched off." : creating ? "Recruitment is set up." : "Recruitment team saved."
      );
    } catch (err) {
      toast.error(err.message || "Could not save the Recruitment setup.", "Not saved");
    } finally {
      setSaving(false);
      setConfirmOff(false);
    }
  };

  return (
    <Page>
      <PageHeader subtitle="Switch Recruitment on and choose who approves hiring, who recruits and who interviews." />

      {data.companies.length > 1 && (
        <Card>
          <FormField label="Company">
            <Select
              options={data.companies.map((c) => ({ value: c.slug, label: c.name }))}
              value={slug}
              isSearchable={false}
              onChange={(value) => {
                const next = data.companies.find((c) => c.slug === value);
                setSlug(value);
                setForm(fromCompany(next));
              }}
            />
          </FormField>
        </Card>
      )}

      {company && !company.can_edit && <Alert tone="info" title="View only">{company.edit_note}</Alert>}

      {company && (
        <Card
          title="Status"
          actions={company.enabled ? <Badge tone="success" dot>On</Badge> : <Badge tone="neutral" dot>Off</Badge>}
        >
          <p>
            Careers page:{" "}
            <a href={company.careers_url} target="_blank" rel="noreferrer">
              {company.careers_url} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </p>
          {!company.enabled && (
            <Alert tone="warning" title="Recruitment is off">
              The careers page is closed and the Recruitment menus are hidden. Save below to switch it back on.
            </Alert>
          )}
        </Card>
      )}

      {creating && noDepartments && (
        <Card>
          <EmptyState
            icon={Briefcase}
            title="Add a department first"
            text="Recruitment hires into departments. Add at least one under Organisation > Departments, then come back."
          />
        </Card>
      )}

      <Card title="Company" subtitle="How the company appears to candidates">
        <FormGrid>
          <FormField label="Company name" required help="Shown on the careers page and in candidate emails.">
            <TextInput value={form.name} maxLength={150} disabled={!editable} onChange={(e) => set("name", e.target.value)} />
          </FormField>
          <FormField
            label="Careers page address"
            required
            help={creating ? "Lowercase letters, numbers and hyphens. It can't be changed later." : "Fixed once set up."}
            error={creating && form.slug && !slugValid ? "Use lowercase letters, numbers and single hyphens." : undefined}
          >
            <TextInput
              value={form.slug}
              maxLength={80}
              disabled={!creating || !editable}
              onChange={(e) => set("slug", e.target.value.trim().toLowerCase())}
            />
          </FormField>
        </FormGrid>
      </Card>

      <Card title="Departments" subtitle="Departments that hire through Recruitment">
        {owned.length > 0 && (
          <p>
            Already hiring:{" "}
            {owned.map((d) => (
              <Badge key={d.id} tone="primary" size="sm">{d.name}</Badge>
            ))}
          </p>
        )}
        <FormField
          label={owned.length > 0 ? "Add departments" : "Departments"}
          required={creating}
          help="A department stays in Recruitment once added, so its past hiring records keep their department."
        >
          <Select
            isMulti
            options={departmentOptions}
            value={form.departments}
            isDisabled={!editable}
            placeholder={departmentOptions.length ? "Choose departments" : "No other departments to add"}
            onChange={(value) => set("departments", value)}
          />
        </FormField>
        {takenElsewhere.length > 0 && (
          <p>
            Used by another Recruitment company: {takenElsewhere.map((d) => `${d.name} (${d.other_company})`).join(", ")}
          </p>
        )}
      </Card>

      <Card
        title="Approvals"
        subtitle="Who approves hiring requests. Each step needs a different person, and nobody approves a request they raised."
      >
        <FormGrid columns={3}>
          <FormField label="HR approver" required help="An HR login. Also manages the careers page settings.">
            <Select
              options={hrOptions}
              value={form.hr_approver_id}
              isDisabled={!editable}
              onChange={(value) => set("hr_approver_id", value)}
            />
          </FormField>
          <FormField label="Manager approver" optional help="If chosen, requests reach this person before HR.">
            <Select
              options={anyOptions}
              value={form.manager_approver_id}
              isClearable
              isDisabled={!editable}
              onChange={(value) => set("manager_approver_id", value)}
            />
          </FormField>
          <FormField label="Finance approver" optional help="An extra approval step for hiring requests.">
            <Select
              options={anyOptions}
              value={form.finance_approver_id}
              isClearable
              isDisabled={!editable}
              onChange={(value) => set("finance_approver_id", value)}
            />
          </FormField>
        </FormGrid>
      </Card>

      <Card title="Team" subtitle="Each person can have one Recruitment role">
        <FormGrid>
          <FullRow>
            <FormField label="Recruiters" optional help="HR logins who raise requests, publish vacancies and manage candidates.">
              <Select
                isMulti
                options={hrOptions.filter((o) => o.value !== form.hr_approver_id)}
                value={form.recruiters}
                isDisabled={!editable}
                onChange={(value) => set("recruiters", value)}
              />
            </FormField>
          </FullRow>
          <FormField label="Hiring managers" optional help="Employee logins who raise hiring requests for their team.">
            <Select
              isMulti
              options={employeeOptions}
              value={form.managers}
              isDisabled={!editable}
              onChange={(value) => set("managers", value)}
            />
          </FormField>
          <FormField label="Interviewers" optional help="Employee logins who give interview feedback.">
            <Select
              isMulti
              options={employeeOptions}
              value={form.interviewers}
              isDisabled={!editable}
              onChange={(value) => set("interviewers", value)}
            />
          </FormField>
        </FormGrid>
      </Card>

      {company && company.enabled && editable && (
        <Card title="Switch Recruitment off" subtitle="Closes the careers page and hides Recruitment. Nothing is deleted.">
          {confirmOff ? (
            <>
              <Alert tone="warning" title="Switch Recruitment off?">
                Candidates can no longer apply and the team loses access until it is switched back on.
              </Alert>
              <Button onClick={() => setConfirmOff(false)} disabled={saving}>Keep it on</Button>{" "}
              <Button variant="danger" loading={saving} onClick={() => save({ enabled: false })}>Switch off</Button>
            </>
          ) : (
            <Toggle checked label="Recruitment is on" onChange={() => setConfirmOff(true)} disabled={saving} />
          )}
        </Card>
      )}

      {editable && (
        <StickyActions start={dirty || (company && !company.enabled) ? "You have unsaved changes." : "All changes saved."}>
          <Button onClick={() => setForm(initial)} disabled={!dirty || saving}>Discard changes</Button>
          <Button
            variant="primary"
            loading={saving}
            disabled={(!dirty && !(company && !company.enabled)) || (creating && noDepartments)}
            onClick={() => save({ enabled: true })}
          >
            {creating ? "Set up Recruitment" : company && !company.enabled ? "Save and switch on" : "Save"}
          </Button>
        </StickyActions>
      )}
    </Page>
  );
};

export default RecruitmentSetupContent;
