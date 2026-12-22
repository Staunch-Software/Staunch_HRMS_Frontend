// "My Documents": the relieving and experience letters; downloadable once HR has published them.
import React, { useState } from "react";
import { Download, FileText } from "lucide-react";
import styles from "../Resignation/Resignation.module.css";
import { Button, Card, EmptyState, formatDate, useToast } from "../../ui";
import { DOC_TYPES, resignationApiService, downloadPdfResult } from "../../services/resignationApiService";

const MyResignationDocuments = ({ resignation }) => {
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);

  if (!resignation) {
    return (
      <Card>
        <EmptyState icon={FileText} title="No documents yet"
          text="Your relieving and experience letters appear here after you resign and HR publishes them." />
      </Card>
    );
  }

  const published = (type) => (resignation.documents || []).find((d) => d.doc_type === type && d.status === "PUBLISHED" && d.can_download);

  const download = async (doc) => {
    setBusyId(doc.id);
    try {
      downloadPdfResult(await resignationApiService.me.documentPdf(resignation.id, doc.id), `${doc.label}.pdf`);
    } catch (err) {
      toast.error(err.message || "Please try again.", "Could not download the letter");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card title="My documents" subtitle={`For resignation ${resignation.request_no}`}>
      <div className={styles.docs}>
        {DOC_TYPES.map((type) => {
          const doc = published(type.value);
          return (
            <div key={type.value} className={styles.doc}>
              <div className={styles.docMain}>
                <span className={styles.docTitle}><FileText size={18} aria-hidden="true" />{type.label}</span>
                {doc ? (
                  <span className={styles.muted}>
                    Reference {doc.reference_no} · Published {formatDate(doc.published_at)}
                  </span>
                ) : (
                  <span className={styles.muted}>
                    Not available yet. The letter is prepared by HR and approved by your reporting manager and HR
                    before it is published here, usually near your last working day.
                  </span>
                )}
              </div>
              {doc && (
                <Button iconLeft={Download} variant="primary" size="sm" loading={busyId === doc.id}
                  onClick={() => download(doc)}>Download PDF</Button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default MyResignationDocuments;
