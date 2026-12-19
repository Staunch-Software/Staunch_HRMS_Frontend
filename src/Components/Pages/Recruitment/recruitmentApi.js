import { apiGet, apiPostJson, apiPutJson } from "../../../services/apiClient";

const scope = (tenantId) => `/recruitment/tenants/${tenantId}`;

export const listCompanies = () => apiGet("/recruitment/tenants");
export const listDepartments = (tenantId) => apiGet(`${scope(tenantId)}/departments`);
export const findReplacementEmployees = (tenantId, departmentId, query) =>
  apiGet(`${scope(tenantId)}/departments/${departmentId}/replacement-employees?q=${encodeURIComponent(query)}`);
export const listRequests = (tenantId, params) => apiGet(`${scope(tenantId)}/requests?${new URLSearchParams(params)}`);
export const getRequest = (tenantId, id) => apiGet(`${scope(tenantId)}/requests/${id}`);
export const createRequest = (tenantId, data) => apiPostJson(`${scope(tenantId)}/requests`, data);
export const updateRequest = (tenantId, id, data) => apiPutJson(`${scope(tenantId)}/requests/${id}`, data);
export const changeRequest = (tenantId, id, data) => apiPostJson(`${scope(tenantId)}/requests/${id}/action`, data);
export const submitRequest = (tenantId, id, version) =>
  apiPostJson(`${scope(tenantId)}/requests/${id}/submit`, { version });
export const decideRequest = (tenantId, id, data) => apiPostJson(`${scope(tenantId)}/requests/${id}/decision`, data);
export const listOpenings = (tenantId, offset) => apiGet(`${scope(tenantId)}/openings?offset=${offset}`);
export const createOpening = (tenantId, data) => apiPostJson(`${scope(tenantId)}/openings`, data);
