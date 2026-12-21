// src/services/resignationApiService.js
// Resignation & exit management: employee self-service (me), reporting manager
// (team) and HR administration (hr), plus label / tone / PDF helpers.
import {
  apiDelete, apiGet, apiGetBlob, apiPostJson, apiPostJsonBlob, apiPutJson, triggerBlobDownload,
} from "./apiClient";

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const remarksBody = (remarks) => ({ remarks: remarks ? String(remarks).trim() || null : null });

export const resignationApiService = {
  me: {
    formInfo: () => apiGet("/me/resignation/form-info"),
    list: () => apiGet("/me/resignations"),
    create: (data) => apiPostJson("/me/resignations", data),
    get: (id) => apiGet(`/me/resignations/${id}`),
    withdraw: (id, remarks) => apiPostJson(`/me/resignations/${id}/withdraw`, remarksBody(remarks)),
    documentPdf: (id, docId) => apiGetBlob(`/me/resignations/${id}/documents/${docId}/download`, "letter.pdf"),
  },

  team: {
    list: () => apiGet("/me/team/resignations"),
    get: (id) => apiGet(`/me/team/resignations/${id}`),
    approve: (id, remarks) => apiPostJson(`/me/team/resignations/${id}/approve`, remarksBody(remarks)),
    reject: (id, remarks) => apiPostJson(`/me/team/resignations/${id}/reject`, { remarks }),
    documentPdf: (id, docId) => apiGetBlob(`/me/team/resignations/${id}/documents/${docId}/preview`, "letter.pdf"),
    approveDocument: (id, docId, remarks) =>
      apiPostJson(`/me/team/resignations/${id}/documents/${docId}/approve`, remarksBody(remarks)),
    rejectDocument: (id, docId, remarks) =>
      apiPostJson(`/me/team/resignations/${id}/documents/${docId}/reject`, { remarks }),
  },

  hr: {
    list: (view, search) => apiGet(`/resignations${query({ view, search })}`),
    counts: () => apiGet("/resignations/counts"),
    get: (id) => apiGet(`/resignations/${id}`),
    approve: (id, data) => apiPostJson(`/resignations/${id}/approve`, data || {}),
    reject: (id, remarks) => apiPostJson(`/resignations/${id}/reject`, { remarks }),
    updateExitDetails: (id, data) => apiPutJson(`/resignations/${id}/exit-details`, data),

    addItem: (id, data) => apiPostJson(`/resignations/${id}/exit-items`, data),
    updateItem: (id, itemId, data) => apiPutJson(`/resignations/${id}/exit-items/${itemId}`, data),
    removeItem: (id, itemId) => apiDelete(`/resignations/${id}/exit-items/${itemId}`),

    generateDocument: (id, docType, fields) => apiPostJson(`/resignations/${id}/documents`, { doc_type: docType, fields }),
    updateDocument: (id, docId, fields) => apiPutJson(`/resignations/${id}/documents/${docId}`, { fields }),
    previewDocument: (id, docType, fields) =>
      apiPostJsonBlob(`/resignations/${id}/documents/preview`, { doc_type: docType, fields }, "letter.pdf"),
    documentPdf: (id, docId) => apiGetBlob(`/resignations/${id}/documents/${docId}/pdf`, "letter.pdf"),
    sendForApproval: (id) => apiPostJson(`/resignations/${id}/documents/send-for-approval`, {}),
    publishDocument: (id, docId, remarks) =>
      apiPostJson(`/resignations/${id}/documents/${docId}/publish`, remarksBody(remarks)),
    rejectDocument: (id, docId, remarks) =>
      apiPostJson(`/resignations/${id}/documents/${docId}/reject`, { remarks }),
    sendDocumentEmail: (id, docId) => apiPostJson(`/resignations/${id}/documents/${docId}/send-email`, {}),

    completeExit: (id, remarks) => apiPostJson(`/resignations/${id}/complete-exit`, remarksBody(remarks)),
  },
};

// --- labels and tones -------------------------------------------------------------

export const CATEGORIES = [
  { value: "HANDOVER", label: "Handover" },
  { value: "WORK", label: "Pending work" },
  { value: "ASSET", label: "Company assets" },
  { value: "ACCESS", label: "System access" },
];

export const DOC_TYPES = [
  { value: "RELIEVING", label: "Relieving Letter" },
  { value: "EXPERIENCE", label: "Experience Letter" },
];

export const docTypeLabel = (type) => DOC_TYPES.find((t) => t.value === type)?.label || type;

const REQUEST_TONES = {
  PENDING_MANAGER: "warning",
  PENDING_HR: "warning",
  REJECTED_BY_MANAGER: "danger",
  REJECTED_BY_HR: "danger",
  HR_APPROVED: "info",
  EXIT_COMPLETED: "success",
  WITHDRAWN: "neutral",
};
export const requestTone = (status) => REQUEST_TONES[status] || "neutral";

const STAGE_META = {
  COMPLETED: { label: "Completed", tone: "success" },
  ACTIVE: { label: "In progress", tone: "primary" },
  WAITING: { label: "Waiting", tone: "warning" },
  REJECTED: { label: "Rejected", tone: "danger" },
  NOT_STARTED: { label: "Not started", tone: "neutral" },
  SKIPPED: { label: "Not applicable", tone: "neutral" },
};
export const stageMeta = (status) => STAGE_META[status] || { label: status || "-", tone: "neutral" };

const STEP_META = {
  PENDING: { label: "Pending", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  SKIPPED: { label: "Not applicable", tone: "neutral" },
};
export const stepMeta = (status) => STEP_META[status] || { label: status || "-", tone: "neutral" };

const ITEM_META = {
  PENDING: { label: "Pending", tone: "warning" },
  COMPLETED: { label: "Completed", tone: "success" },
  WAIVED: { label: "Waived", tone: "neutral" },
};
export const itemMeta = (status) => ITEM_META[status] || { label: status || "-", tone: "neutral" };
export const ITEM_DONE = ["COMPLETED", "WAIVED"];

const DOC_TONES = {
  DRAFT: "neutral",
  PENDING_MANAGER: "warning",
  PENDING_HR: "warning",
  REJECTED_BY_MANAGER: "danger",
  REJECTED_BY_HR: "danger",
  PUBLISHED: "success",
  SUPERSEDED: "neutral",
};
export const docTone = (status) => DOC_TONES[status] || "neutral";

// Document states in which HR can still change the letter.
export const DOC_EDITABLE = ["DRAFT", "REJECTED_BY_MANAGER", "REJECTED_BY_HR"];

export const EVENT_LABELS = {
  SUBMITTED: "Resignation submitted",
  MANAGER_APPROVED: "Approved by manager",
  MANAGER_REJECTED: "Rejected by manager",
  HR_APPROVED: "Approved by HR",
  HR_REJECTED: "Rejected by HR",
  WITHDRAWN: "Withdrawn by employee",
  EXIT_DETAILS_UPDATED: "Notice period / last working day updated",
  EXIT_ITEM_ADDED: "Exit checklist item added",
  EXIT_ITEM_PENDING: "Exit checklist item reopened",
  EXIT_ITEM_COMPLETED: "Exit checklist item completed",
  EXIT_ITEM_WAIVED: "Exit checklist item waived",
  EXIT_ITEM_REMOVED: "Exit checklist item removed",
  DOCUMENT_GENERATED: "Letter generated",
  DOCUMENT_EDITED: "Letter edited",
  DOCUMENT_SENT_FOR_APPROVAL: "Letters sent for approval",
  DOCUMENT_MANAGER_APPROVED: "Letter approved by manager",
  DOCUMENT_MANAGER_REJECTED: "Letter rejected by manager",
  DOCUMENT_PUBLISHED: "Letter approved and published",
  DOCUMENT_HR_REJECTED: "Letter returned for correction",
  EXIT_COMPLETED: "Exit completed",
};

export const eventLabel = (event) =>
  EVENT_LABELS[event] || String(event || "").toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

// --- data helpers -----------------------------------------------------------------

export const isOpenStatus = (status) => ["PENDING_MANAGER", "PENDING_HR", "HR_APPROVED"].includes(status);

// Newest, non-superseded letter of each type.
export const currentDocuments = (documents = []) => {
  const byType = {};
  documents.forEach((doc) => {
    if (doc.status === "SUPERSEDED") return;
    if (!byType[doc.doc_type] || doc.version > byType[doc.doc_type].version) byType[doc.doc_type] = doc;
  });
  return byType;
};

export const exitProgress = (items = [], category) => {
  const scoped = category ? items.filter((i) => i.category === category) : items;
  const done = scoped.filter((i) => ITEM_DONE.includes(i.status)).length;
  return { total: scoped.length, done };
};

export const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const todayIso = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// --- PDF helpers ------------------------------------------------------------------

// Opens a PDF blob in a new browser tab.
export const openPdfBlob = (blob) => {
  const url = window.URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
  const tab = window.open(url, "_blank", "noopener");
  if (!tab) triggerBlobDownload(blob, "letter.pdf");
  setTimeout(() => window.URL.revokeObjectURL(url), 60000);
};

export const downloadPdfResult = ({ blob, filename }, fallback = "letter.pdf") =>
  triggerBlobDownload(blob, filename || fallback);
