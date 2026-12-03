// src/services/employeeLoginApiService.js
// HR management of employee self-service logins. Temporary passwords come
// back only in the bulk-create / reset responses and are never stored.

import { apiGet, apiPostJson } from "./apiClient";

export const employeeLoginApiService = {
  list: (includeInactive = false) =>
    apiGet(`/employee-logins${includeInactive ? "?include_inactive=true" : ""}`),

  bulkCreate: (employeeIds) => apiPostJson("/employee-logins/bulk-create", { employee_ids: employeeIds }),

  createForAllActive: () => apiPostJson("/employee-logins/bulk-create", { all_active: true }),

  resetPassword: (employeeId) => apiPostJson(`/employee-logins/${employeeId}/reset-password`, {}),

  disable: (employeeId) => apiPostJson(`/employee-logins/${employeeId}/disable`, {}),

  enable: (employeeId) => apiPostJson(`/employee-logins/${employeeId}/enable`, {}),

  unlock: (employeeId) => apiPostJson(`/employee-logins/${employeeId}/unlock`, {}),
};
