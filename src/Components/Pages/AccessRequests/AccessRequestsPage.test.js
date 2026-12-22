import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ToastProvider } from "../../../ui";
import AccessRequestsPage from "./AccessRequestsPage";
import { accessRequestApiService } from "../../../services/accessRequestApiService";

jest.mock("react-router-dom", () => ({ Link: ({ children }) => children, useNavigate: () => jest.fn() }), { virtual: true });
jest.mock("../../../services/accessRequestApiService", () => ({
  accessRequestApiService: {
    list: jest.fn(),
    get: jest.fn(),
    employeeOptions: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
    revoke: jest.fn(),
  },
}));

const GURU = { id: 154, employee_code: "STEMP0325", name: "Gurunathan N" };
const unlinked = {
  id: 3, email: "hr.gurunathan@staunchtec.com", auth_method: "MICROSOFT", status: "PENDING",
  employee_id: null, employee_code: null, employee_name: null, otp_verified: true,
  requested_at: "2026-12-17T10:00:00Z", suggested_employee: GURU,
};

const renderPage = () => render(<ToastProvider><AccessRequestsPage /></ToastProvider>);

beforeEach(() => {
  accessRequestApiService.list.mockResolvedValue({ items: [unlinked], pending_count: 1 });
  accessRequestApiService.employeeOptions.mockResolvedValue([
    { id: 1, employee_code: "STEMP0001", name: "Someone Else" },
  ]);
  accessRequestApiService.approve.mockResolvedValue({});
});

test("selecting the suggested employee enables Approve and sends that employee id", async () => {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

  const approve = screen.getAllByRole("button", { name: "Approve" }).pop();
  expect(approve).toBeDisabled();

  const radio = await screen.findByRole("radio", { name: /STEMP0325/ });
  expect(radio).not.toBeChecked(); // suggested, never pre-selected
  fireEvent.click(radio);

  expect(radio).toBeChecked();
  expect(screen.getByText(/Selected:/)).toHaveTextContent("STEMP0325");
  expect(approve).toBeEnabled();

  fireEvent.click(approve);
  await waitFor(() => expect(accessRequestApiService.approve).toHaveBeenCalledWith(3, 154));
});

test("an employee found by search can be selected when there is no suggestion", async () => {
  accessRequestApiService.list.mockResolvedValue({ items: [{ ...unlinked, suggested_employee: null }], pending_count: 1 });
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

  const radio = await screen.findByRole("radio", { name: /STEMP0001/ });
  fireEvent.click(radio);
  expect(screen.getAllByRole("button", { name: "Approve" }).pop()).toBeEnabled();
});
