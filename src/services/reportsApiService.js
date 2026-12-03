// src/services/reportsApiService.js
// HR reports, statutory files, the Payroll Summary page data and the
// employee data check. Every file download is recorded in the activity history.
import { apiGet, apiGetBlob, triggerBlobDownload } from "./apiClient";

const query = (params = {}) => {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? `?${parts.join("&")}` : "";
};

const download = async (path, params, fallback) => {
  const { blob, filename } = await apiGetBlob(`${path}${query(params)}`, fallback);
  triggerBlobDownload(blob, filename);
};

export const getReportOptions = () => apiGet("/reports/options");

export const getPayrollSummary = (params) => apiGet(`/reports/payroll-summary${query(params)}`);
export const getBankReconciliation = (params) => apiGet(`/reports/bank-reconciliation${query(params)}`);
export const checkPfEcr = (params) => apiGet(`/reports/pf-ecr/check${query(params)}`);
export const checkEsi = (params) => apiGet(`/reports/esi/check${query(params)}`);
export const checkTds24q = (params) => apiGet(`/reports/tds-24q/check${query(params)}`);
export const getDataCheck = () => apiGet("/employees/data-check");

export const downloadAttendanceReport = (params) =>
  download("/reports/attendance-lop.xlsx", params, "Attendance_LOP.xlsx");
export const downloadLeaveRegister = (params) =>
  download("/reports/leave-register.xlsx", params, "Leave_Register.xlsx");
export const downloadPayrollSummary = (params) =>
  download("/reports/payroll-summary.xlsx", params, "Payroll_Summary.xlsx");
export const downloadBankReconciliation = (params) =>
  download("/reports/bank-reconciliation.xlsx", params, "Bank_Reconciliation.xlsx");
export const downloadPfEcr = (params) => download("/reports/pf-ecr.txt", params, "PF_ECR.txt");
export const downloadEsi = (params) => download("/reports/esi.xlsx", params, "ESI_Contribution.xlsx");
export const downloadTds24q = (params) => download("/reports/tds-24q.xlsx", params, "TDS_24Q.xlsx");
