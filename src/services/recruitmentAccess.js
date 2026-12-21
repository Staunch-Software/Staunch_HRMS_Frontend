import { useEffect, useState } from "react";
import { apiGet, getAuthToken } from "./apiClient";

// The signed-in user's Recruitment roles ("HR", "MANAGER", "APPROVER"), one
// request per sign-in. Menus show Recruitment only to members.
let cache = { token: null, task: null };
const listeners = new Set();

const loadRoles = () => {
  const token = getAuthToken();
  if (!token) return Promise.resolve([]);
  if (cache.token !== token) {
    const task = apiGet("/recruitment/tenants")
      .then((rows) => (rows || []).map((row) => row.role))
      .catch(() => {
        if (cache.task === task) cache = { token: null, task: null };
        return [];
      });
    cache = { token, task };
  }
  return cache.task;
};

// After Recruitment setup changes: reload the roles and update every menu.
export const refreshRecruitmentRoles = async () => {
  cache = { token: null, task: null };
  const roles = await loadRoles();
  listeners.forEach((listener) => listener(roles));
  return roles;
};

export const useRecruitmentRoles = () => {
  const [roles, setRoles] = useState([]);
  useEffect(() => {
    let active = true;
    loadRoles().then((value) => active && setRoles(value));
    listeners.add(setRoles);
    return () => {
      active = false;
      listeners.delete(setRoles);
    };
  }, []);
  return roles;
};
