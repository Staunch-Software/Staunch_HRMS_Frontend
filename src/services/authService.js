// src/services/authService.js
// Current-user state (role, employee link, must-change-password) kept in
// localStorage next to the token. The backend always re-checks the role, so
// this only drives routing and which menus are shown.

import { apiGet, apiPostJson, apiLogin, setAuthToken, USER_STORAGE_KEY } from "./apiClient";

export const ROLE_HR = "HR";
export const ROLE_EMPLOYEE = "EMPLOYEE";

export const getStoredUser = () => {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const setStoredUser = (user) => {
  try {
    if (user) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch (e) {
    // localStorage unavailable; the next page load re-fetches /auth/me.
  }
};

export const fetchCurrentUser = async () => {
  const me = await apiGet("/auth/me");
  setStoredUser(me);
  return me;
};

export const isHr = (user) => !!user && user.role === ROLE_HR;
export const canUsePortal = (user) => !!user && user.employee_id !== null && user.employee_id !== undefined;

// Where a user lands after login (or when they hit a section they can't use).
export const homePathFor = (user) => {
  if (!user) return "/login";
  if (user.must_change_password) return "/change-password";
  if (isHr(user)) return "/app/dashboard";
  return "/portal";
};

export const loginAndLoadUser = async (username, password) => {
  await apiLogin(username, password);
  return fetchCurrentUser();
};

export const changePassword = async (currentPassword, newPassword) => {
  const result = await apiPostJson("/auth/change-password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  // The change signs out every older session, this one included: keep the fresh token.
  const user = getStoredUser();
  if (result && result.access_token) setAuthToken(result.access_token);
  if (user) setStoredUser({ ...user, must_change_password: false });
  return fetchCurrentUser();
};

export const logout = () => {
  setAuthToken(null);
  setStoredUser(null);
};

export const getMyProfile = () => apiGet("/me/profile");
