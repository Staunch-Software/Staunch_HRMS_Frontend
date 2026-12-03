// Runs a statutory file's validation, shows problems and warnings, then downloads.
import React, { useEffect, useState } from "react";
import { Download, Pencil } from "lucide-react";
import { Alert, Badge, Button, DataTable, Modal, Skeleton, useToast } from "../../../ui";
import styles from "./Reports.module.css";

const problemColumns = [
  { key: "employee_code", header: "Code", sortable: true, width: 110 },
  { key: "name", header: "Name", sortable: true },
  {
    key: "severity",
    header: "Type",
    width: 100,
    render: (p) => <Badge tone={p.severity === "error" ? "danger" : "warning"} size="sm">{p.severity === "error" ? "Error" : "Warning"}</Badge>,
  },
  { key: "message", header: "Problem" },
];

const StatutoryCheckModal = ({ open, onClose, title, subtitle, check, download, summary, note }) => {
  const toast = useToast();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setResult(null);
    setError("");
    setLoading(true);
    check()
      .then((data) => !cancelled && setResult(data))
      .catch((err) => !cancelled && setError(err.message || "Could not check the file."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, check]);

  const runDownload = async () => {
    setDownloading(true);
    try {
      await download();
      toast.success("File downloaded");
      onClose();
    } catch (err) {
      toast.error(err.message, "Could not download");
    } finally {
      setDownloading(false);
    }
  };

  const errors = result?.error_count || 0;
  const problems = result?.problems || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant={errors ? "danger" : "primary"}
            iconLeft={Download}
            loading={downloading}
            disabled={loading || !!error}
            onClick={runDownload}
          >
            {errors ? "Download anyway" : "Download"}
          </Button>
        </>
      }
    >
      <div className={styles.checkBody}>
        {loading && <Skeleton lines={4} />}
        {error && <Alert tone="danger" title="Check failed">{error}</Alert>}
        {result && (
          <>
            {summary && <div className={styles.checkSummary}>{summary(result)}</div>}
            {(result.warnings || []).map((w) => (
              <Alert key={w} tone="warning">{w}</Alert>
            ))}
            {errors > 0 ? (
              <Alert tone="danger" title={`${errors} error${errors === 1 ? "" : "s"} to fix`}>
                The portal will reject the file until these are fixed. Correct the employee records, then check again.
              </Alert>
            ) : (
              <Alert tone="success">No blocking problems found.</Alert>
            )}
            {note && <Alert tone="info">{note}</Alert>}
            {problems.length > 0 && (
              <DataTable
                dense
                columns={problemColumns}
                rows={problems}
                rowKey={(p, i) => `${p.employee_code}-${p.code}-${i}`}
                pagination={{ pageSize: 8 }}
                rowActions={(p) =>
                  p.employee_id ? (
                    <Button variant="ghost" size="sm" iconLeft={Pencil} to={`/app/employee/edit/${p.employee_id}`}>
                      Edit
                    </Button>
                  ) : null
                }
              />
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default StatutoryCheckModal;
