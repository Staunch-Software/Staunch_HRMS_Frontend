// Provider console API client. The console token lives in sessionStorage
// (gone when the tab closes) and is never shared with the customer app.
import { API_BASE_URL } from "../services/apiClient";

const TOKEN_KEY = "staunch_console_token";
const USER_KEY = "staunch_console_user";

export const CONSOLE_API_BASE_URL =
  process.env.REACT_APP_CONTROL_API_URL || API_BASE_URL.replace(/\/api\/v1\/?$/, "") + "/control-api";

const read = (key) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    if (value) window.sessionStorage.setItem(key, value);
    else window.sessionStorage.removeItem(key);
  } catch {
    // Storage blocked: the session lasts until reload.
  }
};

export const getConsoleUser = () => {
  try {
    return JSON.parse(read(USER_KEY) || "null");
  } catch {
    return null;
  }
};

export const setConsoleSession = (session) => {
  write(TOKEN_KEY, session?.access_token || null);
  write(USER_KEY, session?.user ? JSON.stringify(session.user) : null);
};

export const setConsoleUser = (user) => write(USER_KEY, user ? JSON.stringify(user) : null);
export const hasConsoleToken = () => Boolean(read(TOKEN_KEY));
export const signOut = () => setConsoleSession(null);

const errorText = (detail, status) => {
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join("; ");
  if (typeof detail === "string") return detail;
  return `Request failed (${status}).`;
};

const request = async (method, path, body) => {
  const token = read(TOKEN_KEY);
  const response = await fetch(`${CONSOLE_API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    if (response.status === 401 && token) {
      signOut();
      if (!window.location.pathname.startsWith("/console/login")) window.location.assign("/console/login");
    }
    const error = new Error(errorText(data?.detail, response.status));
    error.status = response.status;
    throw error;
  }
  return data;
};

export const consoleApi = {
  login: (username, password) => request("POST", "/auth/login", { username, password }),
  verify: (challenge, code) => request("POST", "/auth/verify", { challenge, code }),
  enroll: (challenge, code) => request("POST", "/auth/enroll", { challenge, code }),
  me: () => request("GET", "/auth/me"),
  changePassword: (current, next) =>
    request("POST", "/auth/change-password", { current_password: current, new_password: next }),

  options: () => request("GET", "/customers/options"),
  customers: () => request("GET", "/customers"),
  customer: (slug) => request("GET", `/customers/${slug}`),
  createCustomer: (payload) => request("POST", "/customers", payload),
  updateCustomer: (slug, payload) => request("PUT", `/customers/${slug}`, payload),
  resumeProvisioning: (slug) => request("POST", `/customers/${slug}/resume-provisioning`),
  firstLogin: (slug) => request("POST", `/customers/${slug}/first-login`),
  suspend: (slug) => request("POST", `/customers/${slug}/suspend`),
  resume: (slug) => request("POST", `/customers/${slug}/resume`),
  requestDeletion: (slug, confirm) => request("POST", `/customers/${slug}/request-deletion`, { confirm }),
  deleteCustomer: (slug, confirm) => request("POST", `/customers/${slug}/delete`, { confirm }),
  addDomain: (slug, host, kind = "app") => request("POST", `/customers/${slug}/domains`, { host, kind }),
  verifyDomain: (slug, id) => request("POST", `/customers/${slug}/domains/${id}/verify`),
  primaryDomain: (slug, id) => request("POST", `/customers/${slug}/domains/${id}/primary`),
  removeDomain: (slug, id) => request("DELETE", `/customers/${slug}/domains/${id}`),

  health: () => request("GET", "/health"),
  customerHealth: (slug) => request("GET", `/customers/${slug}/health`),

  releaseStatus: () => request("GET", "/releases/status"),
  releases: () => request("GET", "/releases"),
  release: (id) => request("GET", `/releases/${id}`),
  startRelease: (payload) => request("POST", "/releases", payload),

  audit: (slug) => request("GET", `/audit${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`),

  grants: (slug) => request("GET", `/support-access${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`),
  createGrant: (payload) => request("POST", "/support-access", payload),
  openGrant: (id) => request("POST", `/support-access/${id}/open`),
  revokeGrant: (id) => request("POST", `/support-access/${id}/revoke`),

  users: () => request("GET", "/users"),
  createUser: (payload) => request("POST", "/users", payload),
  updateUser: (id, payload) => request("PUT", `/users/${id}`, payload),
  resetPassword: (id) => request("POST", `/users/${id}/reset-password`),
  resetTwoFactor: (id) => request("POST", `/users/${id}/reset-2fa`),
};

export const ROLE_OWNER = "Owner";
export const ROLE_SUPPORT = "Support";
export const ROLE_BILLING = "Billing";
