// Rounding Rules, Payslip Settings and payslip PDF downloads (HR and portal).
import {
  apiDelete,
  apiGet,
  apiGetBlob,
  apiPostForm,
  apiPostJson,
  apiPutJson,
  triggerBlobDownload,
} from "./apiClient";

const download = async (path, fallback) => {
  const { blob, filename } = await apiGetBlob(path, fallback);
  triggerBlobDownload(blob, filename);
};

const fileSafe = (text) => String(text || "").replace(/[^A-Za-z0-9_.-]+/g, "_");

export const payslipApiService = {
  getRounding: () => apiGet("/settings/rounding"),
  updateRounding: (body) => apiPutJson("/settings/rounding", body),
  applyNetRounding: (netRounding) => apiPostJson("/settings/rounding/apply-net-rounding", { net_rounding: netRounding }),

  getPayslipSettings: () => apiGet("/settings/payslip"),
  updatePayslipSettings: (body) => apiPutJson("/settings/payslip", body),
  uploadLogo: (file) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm("/settings/payslip/logo", form);
  },
  resetLogo: () => apiDelete("/settings/payslip/logo"),
  getLogoBlob: async () => (await apiGetBlob("/settings/payslip/logo", "logo.png")).blob,
  getPreviewBlob: async (template) =>
    (await apiGetBlob(`/settings/payslip/preview?template=${encodeURIComponent(template)}`, "preview.pdf")).blob,

  downloadPayslip: (runId, employeeId, code) =>
    download(`/payroll-runs/${runId}/payslips/${employeeId}.pdf`, `Payslip_${fileSafe(code || employeeId)}_run${runId}.pdf`),
  downloadRunZip: (runId) => download(`/payroll-runs/${runId}/payslips.zip`, `Payslips_run${runId}.zip`),

  listMyPayslips: () => apiGet("/me/payslips"),
  downloadMyPayslip: (runId, monthLabel) =>
    download(`/me/payslips/${runId}.pdf`, `Payslip_${fileSafe(monthLabel || runId)}.pdf`),
};
