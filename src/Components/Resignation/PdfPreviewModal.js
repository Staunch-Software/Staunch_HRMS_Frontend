// PDF viewer in a dialog. `load()` resolves { blob, filename }; `actions` adds footer buttons.
import React, { useEffect, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import styles from "./Resignation.module.css";
import { Alert, Button, Modal, Skeleton } from "../../ui";
import { openPdfBlob, downloadPdfResult } from "../../services/resignationApiService";

const PdfPreviewModal = ({ title, subtitle, load, onClose, actions }) => {
  const [state, setState] = useState({ loading: true, error: "", result: null, url: "" });

  useEffect(() => {
    let alive = true;
    let objectUrl = "";
    load()
      .then((result) => {
        if (!alive) return;
        objectUrl = window.URL.createObjectURL(new Blob([result.blob], { type: "application/pdf" }));
        setState({ loading: false, error: "", result, url: objectUrl });
      })
      .catch((err) => alive && setState({ loading: false, error: err.message || "Could not load the letter.", result: null, url: "" }));
    return () => {
      alive = false;
      if (objectUrl) window.URL.revokeObjectURL(objectUrl);
    };
  }, [load]);

  const { loading, error, result, url } = state;
  return (
    <Modal
      open
      size="xl"
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <Button iconLeft={ExternalLink} disabled={!result} onClick={() => openPdfBlob(result.blob)}>Open in new tab</Button>
          <Button iconLeft={Download} disabled={!result} onClick={() => downloadPdfResult(result)}>Download</Button>
          <Button onClick={onClose}>Close</Button>
          {actions}
        </>
      }
    >
      {loading && <div className={styles.pdfState}><Skeleton variant="rect" height={320} /></div>}
      {error && <Alert tone="danger" title="Could not open the letter">{error}</Alert>}
      {url && <iframe className={styles.pdfFrame} src={url} title={title} />}
    </Modal>
  );
};

export default PdfPreviewModal;
