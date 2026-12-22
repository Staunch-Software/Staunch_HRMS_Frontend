// src/services/accessRequestApiService.js
// HR review of sign-in access requests (Email OTP and unlinked Microsoft accounts).

import { apiGet, apiPostJson } from "./apiClient";

export const accessRequestApiService = {
  list: ({ status, authMethod } = {}) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (authMethod) params.set("auth_method", authMethod);
    const query = params.toString();
    return apiGet(`/access-requests${query ? `?${query}` : ""}`);
  },

  get: (id) => apiGet(`/access-requests/${id}`),

  employeeOptions: (search = "") => apiGet(`/access-requests/employee-options?search=${encodeURIComponent(search)}`),

  approve: (id, employeeId) => apiPostJson(`/access-requests/${id}/approve`, { employee_id: employeeId ?? null }),

  reject: (id, reason) => apiPostJson(`/access-requests/${id}/reject`, { reason }),

  revoke: (id, reason) => apiPostJson(`/access-requests/${id}/revoke`, { reason }),
};
