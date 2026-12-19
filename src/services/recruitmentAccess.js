import { useEffect, useState } from "react";
import { apiGet, getAuthToken } from "./apiClient";

// The signed-in user's Recruitment roles ("HR", "MANAGER", "APPROVER"), one
// request per sign-in. Menus show Recruitment only to members.
let cache = { token: null, task: null };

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

export const useRecruitmentRoles = () => {
  const [roles, setRoles] = useState([]);
  useEffect(() => {
    let active = true;
    loadRoles().then((value) => active && setRoles(value));
    return () => {
      active = false;
    };
  }, []);
  return roles;
};
