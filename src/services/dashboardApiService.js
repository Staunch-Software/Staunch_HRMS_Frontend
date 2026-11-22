// src/services/dashboardApiService.js
import { apiGet } from "./apiClient";

// GET /dashboard/overview - headcount, attendance, leave, approvals and payroll
// figures for the HR dashboard. asOf: optional "YYYY-MM-DD" (defaults to today).
export const getDashboardOverview = (asOf) =>
  apiGet(`/dashboard/overview${asOf ? `?as_of=${encodeURIComponent(asOf)}` : ""}`);
