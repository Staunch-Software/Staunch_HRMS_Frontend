// Pieces shared by the employee and HR bank change screens: status pill, the
// side-by-side bank detail cards and the proof document viewer.
import React, { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import styles from "./BankChange.module.css";
import { Alert, Badge, Button, KeyValue, Modal, Skeleton } from "../../ui";
import { statusMeta } from "../../services/bankChangeApiService";
import { triggerBlobDownload } from "../../services/apiClient";

export const BankStatusPill = ({ status, label, size }) => {
  const meta = statusMeta(status);
  return <Badge tone={meta.tone} dot size={size}>{label || meta.label}</Badge>;
};

// Bank detail rows; the account number is always the masked form from the API.
export const bankItems = (bank) => [
  { label: "Account holder name", value: bank?.account_holder_name },
  { label: "Bank name", value: bank?.bank_name },
  { label: "Account number", value: bank?.account_number_masked && <span className={styles.mono}>{bank.account_number_masked}</span> },
  { label: "IFSC code", value: bank?.ifsc_code && <span className={styles.mono}>{bank.ifsc_code}</span> },
  { label: "Branch name", value: bank?.branch_name },
];

export const BankDetails = ({ bank, columns = 2 }) => <KeyValue columns={columns} items={bankItems(bank)} />;

const isImage = (contentType) => String(contentType || "").startsWith("image/");

// Loads the proof document with the signed-in session and shows it in a dialog.
export const DocumentModal = ({ title, load, onClose }) => {
  const [state, setState] = useState({ loading: true, error: "", result: null, url: "", type: "" });

  useEffect(() => {
    let alive = true;
    let objectUrl = "";
    load()
      .then((result) => {
        if (!alive) return;
        objectUrl = window.URL.createObjectURL(result.blob);
        setState({ loading: false, error: "", result, url: objectUrl, type: result.blob.type });
      })
      .catch((err) => alive && setState({ loading: false, error: err.message || "Could not load the document.", result: null, url: "", type: "" }));
    return () => {
      alive = false;
      if (objectUrl) window.URL.revokeObjectURL(objectUrl);
    };
  }, [load]);

  const { loading, error, result, url, type } = state;
  return (
    <Modal
      open
      size="xl"
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button iconLeft={Download} disabled={!result} onClick={() => triggerBlobDownload(result.blob, result.filename)}>Download</Button>
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      {loading && <Skeleton variant="rect" height={320} />}
      {error && <Alert tone="danger" title="Could not open the document">{error}</Alert>}
      {url && (isImage(type)
        ? <img className={styles.image} src={url} alt={title} />
        : <iframe className={styles.frame} src={url} title={title} />)}
    </Modal>
  );
};

export const ViewDocumentButton = ({ document, load, title = "Supporting document", size }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size={size} iconLeft={FileText} onClick={() => setOpen(true)}>
        View {document?.document_type_label?.toLowerCase() || "document"}
      </Button>
      {open && <DocumentModal title={document?.file_name ? `${title} · ${document.file_name}` : title} load={load} onClose={() => setOpen(false)} />}
    </>
  );
};
