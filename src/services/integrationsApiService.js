import { apiGet, apiGetBlob, apiPostJson, apiPutJson, triggerBlobDownload } from "./apiClient";

export const integrationsApiService = {
  get: () => apiGet("/settings/integrations"),
  updateBank: (payload) => apiPutJson("/settings/integrations/bank", payload),
  generateBankKeys: (payload) => apiPostJson("/settings/integrations/bank/keys", payload),
  newCallbackToken: () => apiPostJson("/settings/integrations/bank/callback-token", {}),
  downloadCertificate: async () => {
    const { blob, filename } = await apiGetBlob("/settings/integrations/bank/certificate",
      "icici_public_certificate.cer");
    triggerBlobDownload(blob, filename);
  },
  updateAttendance: (payload) => apiPutJson("/settings/integrations/attendance", payload),
  testAttendance: () => apiPostJson("/settings/integrations/attendance/test", {}),
  updateOutlook: (payload) => apiPutJson("/settings/integrations/outlook", payload),
};
