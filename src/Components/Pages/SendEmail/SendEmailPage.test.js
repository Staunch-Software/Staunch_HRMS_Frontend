import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ToastProvider } from "../../../ui";
import SendEmailPage from "./SendEmailPage";
import { emailApiService } from "../../../services/emailApiService";
import { apiGet } from "../../../services/apiClient";

jest.mock("react-router-dom", () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock("../../../services/apiClient", () => ({ apiGet: jest.fn() }));
jest.mock("../../../services/emailApiService", () => ({
  emailApiService: { composeOptions: jest.fn(), send: jest.fn() },
}));

const MAIN = { id: null, address: "hrms@acme.test", name: "Acme HRMS" };
const HR = { id: 7, address: "hr@acme.test", name: "HR Department" };
const PRIYA = { id: 8, address: "priya@acme.test", name: "Priya (HR)" };
const EMPLOYEES = [
  { id: 1, employee_code: "E1", first_name: "Anu", status: "Active", work_email: "anu@acme.test" },
  { id: 2, employee_code: "E2", first_name: "Bala", status: "Active", work_email: null },
];

const renderPage = () => render(<ToastProvider><SendEmailPage /></ToastProvider>);

const pick = async (label, option) => {
  fireEvent.keyDown(screen.getByLabelText(label), { key: "ArrowDown" });
  fireEvent.click(await screen.findByText(option));
};

const write = () => {
  fireEvent.change(screen.getByLabelText(/Subject/), { target: { value: "Office closed" } });
  fireEvent.change(screen.getByLabelText(/Message/), { target: { value: "Closed on Friday." } });
};

beforeEach(() => {
  jest.clearAllMocks();
  emailApiService.composeOptions.mockResolvedValue({ email_enabled: true, senders: [MAIN, HR, PRIYA], direct_sender: PRIYA });
  apiGet.mockImplementation((path) => Promise.resolve(path === "/employees" ? EMPLOYEES : [{ id: 3, name: "Sales" }]));
  emailApiService.send.mockImplementation((body) => Promise.resolve({
    dry_run: body.dry_run, recipients: 1, queued: body.dry_run ? 0 : 1, without_email_count: 1,
    without_email: [{ employee_id: 2, employee_code: "E2", employee_name: "Bala" }],
    sender: body.sender_id === 7 ? HR : body.kind === "DIRECT" ? PRIYA : MAIN,
  }));
});

test("an announcement goes from the chosen mailbox after a review", async () => {
  renderPage();
  await screen.findByRole("button", { name: "Review and send" });
  await pick(/From/, "HR Department <hr@acme.test>");
  write();
  fireEvent.click(screen.getByRole("button", { name: "Review and send" }));

  expect(await screen.findByText(/From HR Department <hr@acme.test> to 1 employee\./)).toBeInTheDocument();
  expect(screen.getByText("Bala (E2)")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Send to 1" }));

  await waitFor(() => expect(emailApiService.send).toHaveBeenCalledTimes(2));
  expect(emailApiService.send.mock.calls[1][0]).toEqual({
    kind: "ANNOUNCEMENT", audience: "ALL", department_id: null, work_location_id: null, employee_ids: [],
    sender_id: 7, subject: "Office closed", body: "Closed on Friday.", dry_run: false,
  });
});

test("a one-to-one message shows the mailbox set in Settings and goes to one employee", async () => {
  renderPage();
  await screen.findByRole("button", { name: "Review and send" });
  fireEvent.click(screen.getByRole("radio", { name: "One-to-one message" }));
  expect(screen.getByDisplayValue("Priya (HR) <priya@acme.test>")).toHaveAttribute("readonly");
  await pick(/^To/, "Anu (E1)");
  write();
  fireEvent.click(screen.getByRole("button", { name: "Review and send" }));
  await screen.findByText("Send this message?");
  expect(emailApiService.send.mock.calls[0][0]).toMatchObject({ kind: "DIRECT", audience: "EMPLOYEES", employee_ids: [1], sender_id: null, dry_run: true });
});

test("nothing can be sent while email is switched off", async () => {
  emailApiService.composeOptions.mockResolvedValue({ email_enabled: false, senders: [MAIN], direct_sender: MAIN });
  renderPage();
  expect(await screen.findByText("Email is switched off")).toBeInTheDocument();
  write();
  expect(screen.getByRole("button", { name: "Review and send" })).toBeDisabled();
});
