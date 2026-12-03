// src/services/employeeExemptionApiService.js
// Employees exempt from attendance, payroll or approvals (senior officials).

import { apiGet, apiPutJson } from "./apiClient";

export const employeeExemptionApiService = {
  list: () => apiGet("/employee-exemptions"),

  // changes: any of { attendance_exempt, payroll_exempt, approval_exempt }.
  update: (employeeId, changes) => apiPutJson(`/employee-exemptions/${employeeId}`, changes),
};
