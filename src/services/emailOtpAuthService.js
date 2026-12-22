// src/services/emailOtpAuthService.js
// Personal-email sign-in: request a six-digit code, then verify it. A correct
// code only proves the mailbox; the backend still needs HR approval before it
// returns a token.

import { apiPostJson, setAuthToken } from "./apiClient";
import { fetchCurrentUser } from "./authService";

export const requestEmailOtp = (email) => apiPostJson("/auth/email-otp/request", { email });

// Resolves to { status, message, user }. `user` is set only when status is "approved".
export const verifyEmailOtp = async (email, otp) => {
  const response = await apiPostJson("/auth/email-otp/verify", { email, otp });
  if (response.status !== "approved") {
    return { status: response.status, message: response.message, user: null };
  }
  if (!response.access_token) {
    throw new Error("Sign-in did not return an HRMS access token.");
  }
  setAuthToken(response.access_token);
  const user = await fetchCurrentUser();
  return { status: "approved", message: response.message, user };
};

export const maskEmail = (email) => {
  const [local = "", domain = ""] = (email || "").split("@");
  if (!domain) return email || "";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"•".repeat(Math.max(local.length - visible.length, 3))}@${domain}`;
};
