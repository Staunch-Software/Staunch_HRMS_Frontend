import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Admin_Login from "./Admin_Login";
import { fetchSignInOptions, microsoftAccessToken } from "../../services/microsoftSignIn";
import { loginWithMicrosoft } from "../../services/microsoftAuthService";
import { requestEmailOtp, verifyEmailOtp } from "../../services/emailOtpAuthService";
import { isNativeApp } from "../../services/mobileAttendance/native";

jest.mock("react-router-dom", () => ({ Navigate: () => null }), { virtual: true });
jest.mock("../../services/microsoftSignIn", () => ({
  fetchSignInOptions: jest.fn(),
  microsoftAccessToken: jest.fn(),
  isCancelled: (err) => err?.errorCode === "user_cancelled",
}));
jest.mock("../../services/microsoftAuthService", () => ({
  loginWithMicrosoft: jest.fn(),
  loginWithMicrosoftGuest: jest.fn(),
  requestGuestInvitation: jest.fn(),
}));
jest.mock("../../services/emailOtpAuthService", () => ({
  requestEmailOtp: jest.fn(),
  verifyEmailOtp: jest.fn(),
  maskEmail: (email) => email,
}));
jest.mock("../../services/mobileAttendance/native", () => ({ isNativeApp: jest.fn(() => false) }));

const MICROSOFT = { tenant_id: "t", client_id: "c" };

beforeEach(() => {
  jest.clearAllMocks();
  isNativeApp.mockReturnValue(false);
});

test("only password sign-in is shown when the company has nothing else switched on", async () => {
  fetchSignInOptions.mockResolvedValue({ microsoft: null, email_code: false, guest_accounts: false });
  render(<Admin_Login />);
  await waitFor(() => expect(fetchSignInOptions).toHaveBeenCalled());
  expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Microsoft/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /email code/ })).not.toBeInTheDocument();
});

test("the company's methods are offered, and Microsoft uses the company's app", async () => {
  fetchSignInOptions.mockResolvedValue({ microsoft: MICROSOFT, email_code: true, guest_accounts: true });
  microsoftAccessToken.mockResolvedValue("ms-token");
  loginWithMicrosoft.mockRejectedValue(new Error("Waiting for HR approval."));
  render(<Admin_Login />);

  fireEvent.click(await screen.findByRole("button", { name: "Sign in with Microsoft" }));
  expect(await screen.findByText("Waiting for HR approval.")).toBeInTheDocument();
  expect(microsoftAccessToken).toHaveBeenCalledWith(MICROSOFT);
  expect(loginWithMicrosoft).toHaveBeenCalledWith("ms-token");
  expect(screen.getByRole("button", { name: /personal email with Microsoft/ })).toBeInTheDocument();
});

test("the phone app hides the Microsoft options", async () => {
  isNativeApp.mockReturnValue(true);
  fetchSignInOptions.mockResolvedValue({ microsoft: MICROSOFT, email_code: true, guest_accounts: true });
  render(<Admin_Login />);
  expect(await screen.findByRole("button", { name: /email code/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Microsoft/ })).not.toBeInTheDocument();
});

test("an email code waiting for HR approval shows the server's message", async () => {
  fetchSignInOptions.mockResolvedValue({ microsoft: null, email_code: true, guest_accounts: false });
  requestEmailOtp.mockResolvedValue({ resend_after_seconds: 0 });
  verifyEmailOtp.mockResolvedValue({ status: "pending", message: "HR will review your request.", user: null });
  render(<Admin_Login />);

  fireEvent.click(await screen.findByRole("button", { name: /email code/ }));
  fireEvent.change(screen.getByLabelText("Personal email"), { target: { value: "asha@gmail.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Send code" }));
  const first = await screen.findByLabelText("Digit 1");
  fireEvent.paste(first.parentElement, { clipboardData: { getData: () => "123456" } });

  expect(await screen.findByText("HR will review your request.")).toBeInTheDocument();
  expect(requestEmailOtp).toHaveBeenCalledWith("asha@gmail.com");
  expect(verifyEmailOtp).toHaveBeenCalledWith("asha@gmail.com", "123456");
});
