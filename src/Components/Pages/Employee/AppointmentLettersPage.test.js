import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AppointmentLettersPage from "./AppointmentLettersPage";
import { apiGet } from "../../../services/apiClient";
import { appointmentLetterApi, previewBlobUrl } from "../../../services/appointmentLetterApi";

jest.mock("react-router-dom", () => ({ Link: "a" }), { virtual: true });
jest.mock("../../../services/apiClient", () => ({ apiGet: jest.fn() }));
jest.mock("../../../services/appointmentLetterApi", () => ({
  appointmentLetterApi: {
    templates: jest.fn(), list: jest.fn(), detail: jest.fn(), employeeContext: jest.fn(),
    payrollStructure: jest.fn(), create: jest.fn(), emailStatus: jest.fn(), retryEmail: jest.fn(),
    preview: jest.fn(), submit: jest.fn(), upload: jest.fn(),
    standardTemplate: jest.fn(), approveStandardTemplate: jest.fn(),
  },
  previewBlobUrl: jest.fn(),
}));
jest.mock("../../../ui", () => ({
  Alert: ({ children, title }) => <div role="alert">{title}{children}</div>,
  Avatar: ({ name }) => <span data-testid="avatar">{name}</span>,
  Badge: ({ children }) => <span>{children}</span>,
  EmptyState: ({ title, text, action }) => <div><p>{title}</p><p>{text}</p>{action}</div>,
  SegmentedControl: () => <div />,
  Skeleton: () => <div>Loading skeleton</div>,
  StatusPill: ({ status, label }) => <span>{label || status}</span>,
  Button: ({ children, onClick, disabled }) => <button onClick={onClick} disabled={disabled}>{children}</button>,
  Card: ({ children, title, actions }) => <section><h2>{title}</h2>{actions}{children}</section>,
  FormField: ({ label, required, children }) => <label data-required={Boolean(required)}>{label}{children}</label>,
  Page: ({ children }) => <main>{children}</main>,
  PageHeader: ({ subtitle }) => <p>{subtitle}</p>,
  Select: ({ options, value, onChange, isDisabled }) => (
    <select value={value || ""} disabled={isDisabled} onChange={(event) => onChange(Number(event.target.value))}>
      <option value="">Select</option>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  ),
  TextInput: ({ invalid, ...props }) => <input aria-invalid={invalid} {...props} />,
  Textarea: (props) => <textarea {...props} />,
}));

const employeeSelect = () => screen.getByLabelText("Employee");

const master = {
  name: "Employee", employee_code: "E2", designation: "Engineer", department: "Tech",
  joining_date: "2025-06-02", work_location: "Bengaluru", employment_type: "Full-time",
  reporting_manager: "Manager", reporting_manager_id: 5,
};
const context = (overrides = {}) => ({
  employee: master, missing_fields: [], open_letter: null, ctc_policy: "CTC policy text",
  approvers: [
    { id: 5, name: "Manager", employee_code: "M5", is_reporting_manager: true },
    { id: 7, name: "Other", employee_code: "O7", is_reporting_manager: false },
  ],
  ...overrides,
});

beforeEach(() => {
  jest.resetAllMocks();
  URL.revokeObjectURL = jest.fn();
  apiGet.mockResolvedValue([
    { id: 2, first_name: "Employee", employee_code: "E2" },
    { id: 5, first_name: "Manager", employee_code: "M5" },
  ]);
  appointmentLetterApi.templates.mockResolvedValue([
    { id: 3, name: "Approved", version_number: 1, status: "APPROVED", approved_by: "hr" },
  ]);
  appointmentLetterApi.employeeContext.mockResolvedValue(context());
  appointmentLetterApi.payrollStructure.mockResolvedValue({ status: "NO_PAYROLL_PROFILE", message: "none", fields: {} });
});

const payrollOk = {
  status: "OK", source: "PAYROLL_PROFILE", as_of: "2025-06-02", calculated_at: "2025-06-01T00:00:00Z",
  basis: "Full month.", warnings: [], other_deductions: [],
  profile: { pay_group_code: "TEST_PAYROLL", pay_group_name: "Test", effective_from: "2025-01-01" },
  fields: { basic: "16800.00", hra: "7200.00", special_allowance: "6000.00", employer_pf: "2184.00", employee_pf: "2016.00" },
  availability: { employer_esi: "NOT_APPLICABLE" },
};

test("fills compensation from Payroll after selecting an employee and shows calculated totals", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  appointmentLetterApi.payrollStructure.mockResolvedValue(payrollOk);
  render(<AppointmentLettersPage />);
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  await waitFor(() => expect(screen.getByLabelText("Basic Salary")).toHaveValue("16800.00"));
  expect(appointmentLetterApi.payrollStructure).toHaveBeenCalledWith(2, undefined, undefined);
  expect(screen.getByLabelText("Employee PF")).toHaveValue("2016.00");
  expect(screen.getByText("Not applicable")).toBeInTheDocument();
  expect(screen.getAllByText(/30,000\.00/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/32,184\.00/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/3,86,208\.00/).length).toBeGreaterThan(0);
});

test("warns instead of filling zeros when Payroll has no applicable profile, and refresh needs confirmation", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  render(<AppointmentLettersPage />);
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  expect(await screen.findByText(/No compensation found in Payroll/)).toBeInTheDocument();
  expect(screen.getByLabelText("Basic Salary")).toHaveValue("");
  appointmentLetterApi.payrollStructure.mockResolvedValue(payrollOk);
  fireEvent.click(screen.getByRole("button", { name: /Refresh from payroll/ }));
  expect(screen.getByText(/replaces all amounts currently shown/)).toBeInTheDocument();
  expect(appointmentLetterApi.payrollStructure).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Replace with Payroll values" }));
  await waitFor(() => expect(screen.getByLabelText("Basic Salary")).toHaveValue("16800.00"));
});

test("auto-fills read-only employee details and blocks saving when Employee Master is incomplete", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  render(<AppointmentLettersPage />);
  await screen.findByText("No Appointment Letters yet.");
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  expect(await screen.findByText("Engineer")).toBeInTheDocument();
  expect(screen.getByText("Bengaluru")).toBeInTheDocument();
  expect(screen.queryByLabelText("Designation")).toBeNull();
  expect(screen.getAllByText("02 Jun 2025").length).toBeGreaterThan(0);
  expect(screen.getByText("Manager")).toBeInTheDocument();
  expect(screen.getByText(/Read-only/)).toBeInTheDocument();

  appointmentLetterApi.employeeContext.mockResolvedValue(
    context({ missing_fields: [{ field: "work_location", label: "Work Location" }] }),
  );
  fireEvent.change(employeeSelect(), { target: { value: "5" } });
  expect(await screen.findByText("Work Location")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save Draft" })).toBeDisabled();
});

test("shows Not available when Employee Master has no reporting manager", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  appointmentLetterApi.employeeContext.mockResolvedValue(context({
    employee: { ...master, reporting_manager: null, reporting_manager_id: null }, approvers: [],
  }));
  render(<AppointmentLettersPage />);
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  expect(await screen.findByText(/No reporting manager is set for this employee/)).toBeInTheDocument();
  expect(screen.getAllByText("Not available").length).toBeGreaterThan(0);
});

test("offers approved templates as selectable cards", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  render(<AppointmentLettersPage />);
  const card = await screen.findByRole("radio", { name: /Approved/ });
  expect(card).toHaveTextContent("Version 1");
  expect(card).toHaveTextContent("Approved by hr");
});

test("HR previews and approves the standard template when none is approved", async () => {
  URL.revokeObjectURL = jest.fn();
  previewBlobUrl.mockReturnValue("blob:standard");
  appointmentLetterApi.templates.mockResolvedValueOnce([])
    .mockResolvedValue([{ id: 3, name: "Standard Appointment Letter", version_number: 1 }]);
  appointmentLetterApi.list.mockResolvedValue([]);
  appointmentLetterApi.standardTemplate.mockResolvedValue({ approved: false, pdf_base64: "JVBER" });
  appointmentLetterApi.approveStandardTemplate.mockResolvedValue({ id: 3, action: "created" });
  render(<AppointmentLettersPage />);
  expect(await screen.findByText("Approve the standard Appointment Letter template")).toBeInTheDocument();
  expect((await screen.findByTitle("Standard Appointment Letter preview")).getAttribute("src")).toBe("blob:standard");
  fireEvent.click(screen.getByRole("button", { name: "Approve this template" }));
  await waitFor(() => expect(appointmentLetterApi.approveStandardTemplate).toHaveBeenCalledTimes(1));
  expect(await screen.findByText(/standard template is approved/)).toBeInTheDocument();
  expect(screen.queryByTitle("Standard Appointment Letter preview")).toBeNull();
});

test("calculates gross and CTC from the structured compensation", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  render(<AppointmentLettersPage />);
  await screen.findByText("No Appointment Letters yet.");
  expect(screen.getAllByText("Not calculated yet").length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText("Basic Salary"), { target: { value: "40000" } });
  fireEvent.change(screen.getByLabelText("HRA"), { target: { value: "10000" } });
  fireEvent.change(screen.getByLabelText("Employer PF"), { target: { value: "4800" } });
  expect(screen.queryByText("Not calculated yet")).toBeNull();
  expect(screen.getAllByText(/50,000\.00/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/54,800\.00/).length).toBeGreaterThan(0);
});

test("requires HR preview, defaults to the reporting manager and demands a reason for another approver", async () => {
  const draft = { id: 4, employee_id: 2, template_id: 3, version_number: 1, status: "DRAFT",
    has_pdf: true, employee: master, compensation: {}, terms: {}, events: [] };
  appointmentLetterApi.list.mockResolvedValue([draft]);
  appointmentLetterApi.detail.mockResolvedValue({ ...draft, manager_employee_id: null });
  appointmentLetterApi.preview.mockResolvedValue({ pdf_base64: "JVBER", preview_token: "hr-token" });
  appointmentLetterApi.submit.mockResolvedValue({ status: "PENDING_MANAGER" });
  previewBlobUrl.mockReturnValue("blob:hr-preview");
  render(<AppointmentLettersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  await screen.findByRole("button", { name: "Preview PDF" });
  fireEvent.change(screen.getByLabelText("Approver"), { target: { value: "5" } });
  expect(screen.getByRole("button", { name: "Submit to Manager" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Preview PDF" }));
  expect(await screen.findByTitle("Appointment Letter PDF")).toHaveAttribute("src", "blob:hr-preview");
  fireEvent.click(screen.getByRole("button", { name: "Submit to Manager" }));
  await waitFor(() => expect(appointmentLetterApi.submit).toHaveBeenCalledWith(4, {
    manager_employee_id: 5, preview_token: "hr-token",
  }));
});

test("another approver needs a reason of at least ten characters", async () => {
  const draft = { id: 4, employee_id: 2, template_id: 3, version_number: 1, status: "DRAFT",
    has_pdf: true, employee: master, compensation: {}, terms: {}, events: [], manager_employee_id: 7 };
  appointmentLetterApi.list.mockResolvedValue([draft]);
  appointmentLetterApi.detail.mockResolvedValue(draft);
  appointmentLetterApi.preview.mockResolvedValue({ pdf_base64: "JVBER", preview_token: "hr-token" });
  previewBlobUrl.mockReturnValue("blob:hr-preview");
  render(<AppointmentLettersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  fireEvent.click(await screen.findByRole("button", { name: "Preview PDF" }));
  await screen.findByTitle("Appointment Letter PDF");
  expect(screen.getByRole("button", { name: "Submit to Manager" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Reason for choosing an approver/), { target: { value: "On long leave" } });
  expect(screen.getByRole("button", { name: "Submit to Manager" })).toBeEnabled();
});

test("uploads a prepared PDF only on an upload draft", async () => {
  const draft = { id: 6, employee_id: 2, template_id: null, source_type: "UPLOAD",
    version_number: 1, status: "DRAFT", has_pdf: false, employee: master,
    compensation: {}, terms: {}, events: [] };
  appointmentLetterApi.list.mockResolvedValue([draft]);
  appointmentLetterApi.detail.mockResolvedValue(draft);
  appointmentLetterApi.upload.mockResolvedValue(draft);
  render(<AppointmentLettersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  const button = await screen.findByRole("button", { name: "Upload PDF" });
  expect(button).toBeDisabled();
  const file = new File(["%PDF"], "letter.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText("Prepared PDF (maximum 10 MiB)"), { target: { files: [file] } });
  fireEvent.click(button);
  await waitFor(() => expect(appointmentLetterApi.upload).toHaveBeenCalledWith(6, file));
});

test("offers optional Additional conditions instead of editable terms and conditions", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  render(<AppointmentLettersPage />);
  await screen.findByText("No Appointment Letters yet.");
  expect(screen.getByLabelText(/Additional conditions \(optional\)/)).toBeInTheDocument();
  expect(screen.queryByText(/Terms and conditions \(one per line\)/)).toBeNull();
});

test("saves a draft with both periods empty and without required indicators", async () => {
  const draft = { id: 4, employee_id: 2, template_id: 3, status: "DRAFT",
    employee: master, compensation: {}, terms: {}, events: [] };
  appointmentLetterApi.list.mockResolvedValue([]);
  appointmentLetterApi.create.mockResolvedValue(draft);
  appointmentLetterApi.detail.mockResolvedValue(draft);
  render(<AppointmentLettersPage />);
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  await screen.findByText("Engineer");
  const probation = screen.getByLabelText("Probation period");
  const notice = screen.getByLabelText("Notice period");
  expect(probation).not.toBeRequired();
  expect(notice).not.toBeRequired();
  expect(probation.closest("label")).toHaveAttribute("data-required", "false");
  expect(notice.closest("label")).toHaveAttribute("data-required", "false");
  expect(screen.getByLabelText("Issue date").closest("label")).toHaveAttribute("data-required", "true");
  fireEvent.change(screen.getByLabelText("Issue date"), { target: { value: "2025-05-20" } });
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "A Signer" } });
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "HR Head" } });
  fireEvent.change(screen.getByLabelText("Basic Salary"), { target: { value: "40000" } });
  fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
  await waitFor(() => expect(appointmentLetterApi.create).toHaveBeenCalledWith(
    expect.objectContaining({ terms: {
      issue_date: "2025-05-20", authorized_signatory_name: "A Signer", authorized_signatory_title: "HR Head",
    } }),
  ));
});

test("never fills a later pay profile silently; HR must explicitly confirm one", async () => {
  appointmentLetterApi.list.mockResolvedValue([]);
  appointmentLetterApi.payrollStructure.mockResolvedValueOnce({
    status: "NO_PROFILE_ON_DATE", message: "No pay profile was in force.", as_of: "2025-11-10", fields: {},
    candidates: [{ id: 51, pay_group_name: "Chennai HO", pay_group_code: "CHENNAI_HO",
      effective_from: "2026-09-01", effective_to: null, relation: "AFTER_DATE" }],
  });
  render(<AppointmentLettersPage />);
  await screen.findByRole("option", { name: /E2/ });
  fireEvent.change(employeeSelect(), { target: { value: "2" } });
  const confirm = await screen.findByRole("button", { name: /Use this profile/ });
  expect(screen.getByLabelText("Basic Salary")).toHaveValue("");
  appointmentLetterApi.payrollStructure.mockResolvedValue({ ...payrollOk, confirmation: { confirmed_profile_id: 51 } });
  fireEvent.click(confirm);
  await waitFor(() => expect(screen.getByLabelText("Basic Salary")).toHaveValue("16800.00"));
  expect(appointmentLetterApi.payrollStructure).toHaveBeenLastCalledWith(2, undefined, 51);
});

test("shows email delivery status of a published letter and lets HR retry a skipped email", async () => {
  const published = { id: 8, employee_id: 2, template_id: 3, version_number: 1, status: "PUBLISHED",
    has_pdf: true, employee: master, compensation: {}, terms: {}, events: [] };
  appointmentLetterApi.list.mockResolvedValue([published]);
  appointmentLetterApi.detail.mockResolvedValue(published);
  appointmentLetterApi.emailStatus.mockResolvedValue({
    status: "SKIPPED", to_address: null, reason: "No valid personal email address is stored in Employee Master.",
    can_retry: true });
  appointmentLetterApi.retryEmail.mockResolvedValue({ status: "QUEUED", to_address: "a@example.test", can_retry: false });
  render(<AppointmentLettersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  expect(await screen.findByText(/Skipped \(no personal email address\)/)).toBeInTheDocument();
  expect(screen.getByText(/No valid personal email address/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retry email" }));
  expect(await screen.findByText("Queued")).toBeInTheDocument();
  expect(screen.getByText(/a@example\.test/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Retry email" })).toBeNull();
});
