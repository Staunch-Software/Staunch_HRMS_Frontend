// Go-live Excel imports (pay profiles, opening salary/TDS, opening leave
// balances) and the employee master export.
import { apiGetBlob, apiPostForm, apiPostJson, triggerBlobDownload } from "./apiClient";

const download = async (path, fallback) => {
  const { blob, filename } = await apiGetBlob(path, fallback);
  triggerBlobDownload(blob, filename);
};

export const dataImportApiService = {
  downloadTemplate: (kind) => download(`/data-imports/${kind}/template`, `${kind}.xlsx`),
  preview: (kind, file) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm(`/data-imports/${kind}/preview`, form);
  },
  commit: (kind, batchId) => apiPostJson(`/data-imports/${kind}/commit`, { batch_id: batchId }),
  downloadEmployeeExport: () => download("/employees/import/master/export", "employee_master_export.xlsx"),
};
