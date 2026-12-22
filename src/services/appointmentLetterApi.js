import { apiGet, apiGetBlob, apiPostForm, apiPostJson, apiPutJson, triggerBlobDownload } from "./apiClient";

const hr = "/appointment-letters";
const me = "/me/appointment-letters";

export const appointmentLetterApi = {
  templates: () => apiGet(`${hr}/templates`),
  standardTemplate: () => apiGet(`${hr}/templates/standard`),
  approveStandardTemplate: () => apiPostJson(`${hr}/templates/standard/approve`, {}),
  employeeContext: (employeeId) => apiGet(`${hr}/employees/${employeeId}/context`),
  payrollStructure: (employeeId, asOf, profileId) => {
    const query = [asOf && `as_of=${encodeURIComponent(asOf)}`, profileId && `profile_id=${encodeURIComponent(profileId)}`]
      .filter(Boolean).join("&");
    return apiGet(`${hr}/employees/${employeeId}/payroll-structure${query ? `?${query}` : ""}`);
  },
  previewTemplate: (templateId, body) => apiPostJson(`${hr}/templates/${templateId}/preview`, body),
  list: () => apiGet(hr),
  detail: (id) => apiGet(`${hr}/${id}`),
  create: (body) => apiPostJson(hr, body),
  edit: (id, body) => apiPutJson(`${hr}/${id}`, body),
  correction: (id, body) => apiPostJson(`${hr}/${id}/correction`, body),
  generate: (id) => apiPostJson(`${hr}/${id}/generate`, {}),
  upload: (id, file) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm(`${hr}/${id}/upload`, form);
  },
  preview: (id) => apiGet(`${hr}/${id}/preview`),
  submit: (id, body) => apiPostJson(`${hr}/${id}/submit`, body),
  decideHr: (id, body) => apiPostJson(`${hr}/${id}/decision`, body),
  publish: (id) => apiPostJson(`${hr}/${id}/publish`, {}),
  emailStatus: (id) => apiGet(`${hr}/${id}/email-status`),
  retryEmail: (id) => apiPostJson(`${hr}/${id}/email/retry`, {}),
  hrPdf: (id) => apiGetBlob(`${hr}/${id}/pdf`, "appointment-letter.pdf"),
  pending: () => apiGet(`${me}/pending`),
  review: (id) => apiGet(`${me}/${id}/review`),
  decideManager: (id, body) => apiPostJson(`${me}/${id}/decision`, body),
  mine: () => apiGet(me),
  download: async (id) => {
    const { blob, filename } = await apiGetBlob(`${me}/${id}/pdf`, "appointment-letter.pdf");
    triggerBlobDownload(blob, filename);
  },
};

export const previewBlobUrl = (base64) => {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
};
