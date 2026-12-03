// Salary advances (HR) and the employee's own advances (portal).
import { apiGet, apiPostJson, apiPutJson } from "./apiClient";

const query = (params) => {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const salaryAdvanceApiService = {
  list: (params) => apiGet(`/salary-advances${query(params)}`),
  get: (id) => apiGet(`/salary-advances/${id}`),
  create: (body) => apiPostJson("/salary-advances", body),
  update: (id, body) => apiPutJson(`/salary-advances/${id}`, body),
  setSkipMonth: (id, month, skip) => apiPostJson(`/salary-advances/${id}/skip-month`, { month, skip }),
  close: (id, note) => apiPostJson(`/salary-advances/${id}/close`, { note: note || null }),
  cancel: (id, note) => apiPostJson(`/salary-advances/${id}/cancel`, { note: note || null }),

  listMine: () => apiGet("/me/salary-advances"),
};
