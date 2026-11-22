// Add or edit a department (/app/organisation/departments/add, /app/organisation/departments/:id/edit).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { useDepartments } from "../../../Contexts/DepartmentContext";
import { useEmployees } from "../../../Contexts/EmployeeContext";
import { Alert, Button, Card, FormField, PageHeader, Select, TextInput, Textarea, useToast } from "../../../ui";
import { employeeLoginApiService } from "../../../services/employeeLoginApiService";
import CredentialsModal from "../EmployeeLogins/CredentialsModal";
import { FormGrid, FullRow } from "../../Shared/FormLayout";
import styles from "../Organisation/Organisation.module.css";

const LIST_PATH = "/app/organisation/departments";
const REQUIRED_MSG = "Department Name and Code are required.";
const EMPTY = { name: "", code: "", description: "", status: "Active", managerEmployeeId: null };

const AddDepartment = () => {
  const { id } = useParams();
  const { departments, saveDepartment, refreshDepartments } = useDepartments();
  const { employees } = useEmployees();
  const navigate = useNavigate();
  const toast = useToast();
  const [logins, setLogins] = useState(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [credentials, setCredentials] = useState(null);
  const existing = id ? (departments || []).find((d) => String(d.id) === String(id)) : null;
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing) {
      setForm({
        name: existing.name || "", code: existing.code || "", description: existing.description || "",
        status: existing.status || "Active", managerEmployeeId: existing.managerEmployeeId || null,
      });
    }
  }, [existing]);

  const loadLogins = useCallback(() => {
    employeeLoginApiService
      .list(true)
      .then((rows) => setLogins(Object.fromEntries((rows || []).map((r) => [String(r.employee_id), r]))))
      .catch(() => setLogins(null));
  }, []);

  useEffect(loadLogins, [loadLogins]);

  const managerId = form.managerEmployeeId ? String(form.managerEmployeeId) : null;
  const managerLogin = managerId && logins ? logins[managerId] : null;
  const managerName = useMemo(() => {
    const e = (Array.isArray(employees) ? employees : []).find((x) => String(x.id) === managerId);
    return e ? [e.firstName, e.lastName].filter(Boolean).join(" ") : "The manager";
  }, [employees, managerId]);
  const loginProblem = !managerId || !logins ? null : !managerLogin?.has_login ? "none" : managerLogin.login_enabled ? null : "disabled";

  const fixLogin = async () => {
    setLoginBusy(true);
    try {
      if (loginProblem === "none") {
        const result = await employeeLoginApiService.bulkCreate([parseInt(managerId, 10)]);
        if (result.created?.length) setCredentials(result);
        else toast.error(result.skipped?.[0]?.reason || "The login could not be created.", "Login not created");
      } else {
        await employeeLoginApiService.enable(parseInt(managerId, 10));
        toast.success(`${managerName}'s login is enabled.`);
      }
      loadLogins();
      if (refreshDepartments) refreshDepartments();
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not update the login");
    } finally {
      setLoginBusy(false);
    }
  };

  const managerOptions = useMemo(() => {
    const list = (Array.isArray(employees) ? employees : []).filter(
      (e) => (e.status || "").toLowerCase() === "active" || String(e.id) === String(form.managerEmployeeId)
    );
    return list
      .map((e) => ({ value: String(e.id), label: `${[e.firstName, e.lastName].filter(Boolean).join(" ")} (${e.employeeId})` }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [employees, form.managerEmployeeId]);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (error === REQUIRED_MSG) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.name.trim() || !form.code.trim()) {
      setError(REQUIRED_MSG);
      return;
    }
    const code = form.code.trim().toUpperCase();
    if ((departments || []).some((d) => d.code?.toUpperCase() === code && String(d.id) !== String(id))) {
      setError(`Department code "${code}" already exists.`);
      return;
    }
    setBusy(true);
    try {
      const saved = await saveDepartment(id, { ...form, name: form.name.trim(), code, description: form.description.trim() });
      if (saved?.warning) toast.warning(saved.warning, "Department saved");
      navigate(LIST_PATH);
    } catch (err) {
      setError(err.message || "Failed to save the department. Please try again.");
      setBusy(false);
    }
  };

  const missing = error === REQUIRED_MSG;
  const title = id ? "Edit department" : "Add department";

  if (id && !existing && (departments || []).length > 0) {
    return (
      <div className={styles.formPage}>
        <Alert tone="danger" title="Department not found" action={<Button size="sm" to={LIST_PATH}>Back to departments</Button>} />
      </div>
    );
  }

  return (
    <div className={styles.formPage}>
      <PageHeader
        breadcrumbs={[{ label: "Departments", to: LIST_PATH }, { label: title }]}
        title={title}
        subtitle="Departments group employees; designations are created inside a department."
      />
      <form onSubmit={handleSubmit} noValidate>
        <Card
          title="Department details"
          footer={
            <div className={styles.footerActions}>
              <Button onClick={() => navigate(LIST_PATH)} disabled={busy}>Cancel</Button>
              <Button type="submit" variant="primary" loading={busy}>Save department</Button>
            </div>
          }
        >
          <div className={styles.formStack}>
            {error && !missing && <Alert tone="danger">{error}</Alert>}
            <FormGrid>
              <FormField label="Department name" required error={missing && !form.name.trim() ? "Enter the department name." : undefined}>
                <TextInput id="departmentName" name="departmentName" value={form.name} onChange={(e) => set("name")(e.target.value)}
                  maxLength={100} autoFocus />
              </FormField>
              <FormField label="Department code" required help="A short unique code (e.g., HR, ENG)."
                error={missing && !form.code.trim() ? "Enter a short code." : undefined}>
                <TextInput id="departmentCode" name="departmentCode" value={form.code}
                  onChange={(e) => set("code")(e.target.value.toUpperCase())} maxLength={10} style={{ textTransform: "uppercase" }} />
              </FormField>
              <FormField label="Department manager" optional
                help="Approves leave, permission and WFH requests of this department. Must be an active employee with a login.">
                <Select options={managerOptions} value={form.managerEmployeeId ? String(form.managerEmployeeId) : null}
                  onChange={(v) => set("managerEmployeeId")(v || null)} placeholder="Search employee" isClearable />
              </FormField>
              {loginProblem && (
                <FullRow>
                  <Alert
                    tone="warning"
                    title={loginProblem === "none" ? `${managerName} has no login, so approvals will skip them` : `${managerName}'s login is disabled, so approvals will skip them`}
                    action={
                      <Button size="sm" iconLeft={KeyRound} loading={loginBusy} onClick={fixLogin}>
                        {loginProblem === "none" ? "Create login" : "Enable login"}
                      </Button>
                    }
                  >
                    Requests from this department go straight to HR until the manager can sign in. Requests already
                    waiting with HR move to the manager once the login exists.
                  </Alert>
                </FullRow>
              )}
              <FullRow>
                <FormField label="Description" optional>
                  <Textarea id="description" name="description" value={form.description}
                    onChange={(e) => set("description")(e.target.value)} rows={4} maxLength={500} />
                </FormField>
              </FullRow>
            </FormGrid>
          </div>
        </Card>
      </form>
      {credentials && <CredentialsModal result={credentials} onClose={() => setCredentials(null)} />}
    </div>
  );
};

export default AddDepartment;
