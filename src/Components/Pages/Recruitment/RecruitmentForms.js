import React, { useEffect, useState } from "react";
import { Alert, Button } from "../../../ui";
import { findReplacementEmployees } from "./recruitmentApi";
import styles from "./Recruitment.module.css";

export const LABELS = {
  DRAFT: "Draft", PENDING: "Pending approval", APPROVED: "Approved", RETURNED: "Returned",
  REJECTED: "Rejected", NEW: "New hire", REPLACEMENT: "Replacement", FULL_TIME: "Full-time",
  PART_TIME: "Part-time", CONTRACT: "Contract", TEMPORARY: "Temporary", INTERNSHIP: "Internship",
  ONSITE: "On-site", HYBRID: "Hybrid", REMOTE: "Remote", INTERNAL: "Internal", PUBLIC: "Public",
  MANAGER: "Manager", HR: "HR", FINANCE: "Finance",
};
export const label = (value) => LABELS[value] || value;

const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "TEMPORARY", "INTERNSHIP"];

const REQUEST_DEFAULTS = {
  department_id: "", designation_id: "", headcount: "1", request_type: "NEW", replaces_employee_id: "",
  employment_type: "FULL_TIME", work_location: "", currency: "INR", annual_budget: "", salary_min: "",
  salary_max: "", target_join_date: "", experience_min: "0", experience_max: "0", qualifications: "",
  skills: "", justification: "",
};

function initialRequest(request) {
  return request ? Object.fromEntries(Object.keys(REQUEST_DEFAULTS).map((key) => [key, request[key] ?? ""])) :
    REQUEST_DEFAULTS;
}

function useForm(initialValues, save) {
  const [values, setValues] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const field = (name, overrides = {}) => ({
    name,
    value: values[name],
    onChange: (event) => {
      const value = event.target.value;
      setValues((current) => ({ ...current, [name]: value, ...overrides }));
    },
  });
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await save(values);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  return { values, field, submit, saving, error };
}

function Choice({ title, items, empty, field, required = true }) {
  return (
    <label>
      {title}
      <select required={required} {...field}>
        {empty && <option value="">{empty}</option>}
        {items.map((item) => (
          <option key={item.id ?? item} value={item.id ?? item}>{item.name ?? label(item)}</option>
        ))}
      </select>
    </label>
  );
}

function Input({ title, multi = false, field, ...props }) {
  return (
    <label>
      {title}
      {multi ? <textarea rows={3} maxLength={4000} {...field} {...props} /> :
        <input maxLength={150} {...field} {...props} />}
    </label>
  );
}

function RangeFields({ field }) {
  return (
    <>
      <Input title="Minimum annual salary" type="number" min="0" step="0.01" field={field("salary_min")} required />
      <Input title="Maximum annual salary" type="number" min="0" step="0.01" field={field("salary_max")} required />
      <Input title="Minimum experience (years)" type="number" min="0" max="80" step="0.1" field={field("experience_min")} required />
      <Input title="Maximum experience (years)" type="number" min="0" max="80" step="0.1" field={field("experience_max")} required />
    </>
  );
}

function ReplacementField({ tenantId, departmentId, field, request }) {
  const [term, setTerm] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(
    request?.replaces_employee_id ? { id: request.replaces_employee_id, name: request.replacement_employee_name } : null
  );

  useEffect(() => {
    if (!departmentId || term.trim().length < 2) {
      setItems([]);
      setError("");
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      findReplacementEmployees(tenantId, departmentId, term.trim()).then((data) => {
        if (active) {
          setItems(data);
          setError("");
        }
      }).catch((err) => {
        if (active) {
          setItems([]);
          setError(err.message);
        }
      });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tenantId, departmentId, term]);

  const options = selected && !items.some((item) => item.id === selected.id) ? [selected, ...items] : items;
  const choose = (event) => {
    setSelected(options.find((item) => item.id === Number(event.target.value)) || null);
    field.onChange(event);
  };
  return (
    <>
      <Input title="Find replacement employee" type="search" field={{ value: term, onChange: (e) => setTerm(e.target.value) }}
        placeholder="Name or employee code" disabled={!departmentId} />
      <Choice title="Replacement employee (if known)" items={options} empty="No specific employee"
        required={false} field={{ ...field, onChange: choose }} />
      {error && <Alert tone="danger">{error}</Alert>}
    </>
  );
}

export function RequestForm({ tenantId, departments, request, onSave, onCancel }) {
  const { values, field, submit, saving, error } = useForm(() => initialRequest(request), (data) => onSave({
    ...data,
    department_id: Number(data.department_id),
    designation_id: Number(data.designation_id),
    headcount: Number(data.headcount),
    replaces_employee_id: data.replaces_employee_id ? Number(data.replaces_employee_id) : null,
  }));
  const department = departments.find((item) => item.id === Number(values.department_id));
  return (
    <form onSubmit={submit} className={styles.form}>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className={styles.fields}>
        <Choice title="Department" items={departments} empty="Select a department"
          field={field("department_id", { designation_id: "", replaces_employee_id: "" })} />
        <Choice title="Designation" items={department?.designations || []} empty="Select a designation" field={field("designation_id")} />
        <Choice title="Hiring request type" items={["NEW", "REPLACEMENT"]}
          field={field("request_type", { replaces_employee_id: "" })} />
        <Input title="Headcount" type="number" min="1" max="10000" field={field("headcount")} required />
        {values.request_type === "REPLACEMENT" && (
          <ReplacementField key={values.department_id} tenantId={tenantId} departmentId={values.department_id}
            request={request?.department_id === Number(values.department_id) ? request : null}
            field={field("replaces_employee_id")} />
        )}
        <Choice title="Employment type" items={EMPLOYMENT_TYPES} field={field("employment_type")} />
        <Input title="Work location" field={field("work_location")} required />
        <Input title="Currency code" pattern="[A-Za-z]{3}" maxLength={3} field={field("currency")} required />
        <Input title="Total annual budget" type="number" min="0" step="0.01" field={field("annual_budget")} required />
        <RangeFields field={field} />
        <Input title="Target joining date" type="date" field={field("target_join_date")} required />
        <Input title="Qualifications" field={field("qualifications")} />
        <Input title="Skills" field={field("skills")} />
      </div>
      <Input title="Hiring justification" multi field={field("justification")} required />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>{request ? "Save revision" : "Save draft"}</Button>
      </div>
    </form>
  );
}

export function OpeningForm({ request, onSave, onCancel }) {
  const remaining = request.headcount - request.allocated_count;
  const { field, submit, saving, error } = useForm({
    title: request.designation_name, slug: "", description: "", city: request.work_location, country: "IN",
    workplace_type: "ONSITE", employment_type: request.employment_type, target_count: "1",
    salary_min: request.salary_min, salary_max: request.salary_max, experience_min: request.experience_min,
    experience_max: request.experience_max, skills: request.skills, qualifications: request.qualifications,
    benefits: "", deadline: "", visibility: "INTERNAL",
  }, (data) => onSave({
    ...data, target_count: Number(data.target_count), request_id: request.id, request_version: request.version,
  }));
  return (
    <form onSubmit={submit} className={styles.form}>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className={styles.fields}>
        <Input title="Job title" field={field("title")} required />
        <Input title="Vacancy URL slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100}
          placeholder="qa-engineer" field={field("slug")} required />
        <Input title="City" maxLength={100} field={field("city")} required />
        <Input title="Country code" pattern="[A-Za-z]{2}" maxLength={2} field={field("country")} required />
        <Choice title="Workplace type" items={["ONSITE", "HYBRID", "REMOTE"]} field={field("workplace_type")} />
        <Choice title="Intended visibility" items={["INTERNAL", "PUBLIC"]} field={field("visibility")} />
        <Input title={`Openings (${remaining} available)`} type="number" min="1" max={remaining} field={field("target_count")} required />
        <Input title="Application deadline" type="date" field={field("deadline")} required />
        <RangeFields field={field} />
        <Input title="Skills" field={field("skills")} />
        <Input title="Qualifications" field={field("qualifications")} />
      </div>
      <Input title="Job description" multi field={field("description")} required />
      <Input title="Benefits" multi field={field("benefits")} />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>Create draft vacancy</Button>
      </div>
    </form>
  );
}

export function DecisionForm({ request, onSave, onCancel }) {
  const { values, field, submit, saving, error } = useForm({ decision: "APPROVED", reason: "" }, (data) =>
    onSave({ ...data, version: request.version }));
  return (
    <form onSubmit={submit} className={styles.form}>
      {error && <Alert tone="danger">{error}</Alert>}
      <label>
        Decision
        <select {...field("decision")}>
          <option value="APPROVED">Approve</option>
          <option value="RETURNED">Return for revision</option>
          <option value="REJECTED">Reject</option>
        </select>
      </label>
      <Input title="Reason" multi field={field("reason")} required={values.decision !== "APPROVED"} />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>Record decision</Button>
      </div>
    </form>
  );
}
