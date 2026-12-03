import { apiGet, apiPostJson, apiPutJson } from "./apiClient";

const query = (params) => {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const emailApiService = {
  getSettings: () => apiGet("/settings/email"),
  updateSettings: (payload) => apiPutJson("/settings/email", payload),
  sendTest: (to) => apiPostJson("/settings/email/test", { to }),
  listMessages: (params) => apiGet(`/email-messages${query(params)}`),
  retryMessage: (id) => apiPostJson(`/email-messages/${id}/retry`, {}),
  retryFailed: () => apiPostJson("/email-messages/retry-failed", {}),
  payslipEmailSummary: (runId) => apiGet(`/payroll-runs/${runId}/payslips/email-summary`),
  emailPayslips: (runId, employeeIds) =>
    apiPostJson(`/payroll-runs/${runId}/payslips/email`, employeeIds ? { employee_ids: employeeIds } : {}),
};
