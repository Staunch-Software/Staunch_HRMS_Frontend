import React, { useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { cx } from "../../../ui/utils";
import styles from "./FileDropZone.module.css";

const fileSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Drag-and-drop or click-to-choose for a single file (.xlsx by default). compact: one-line layout.
const FileDropZone = ({ file, onFile, accept = ".xlsx", prompt, hint = "Excel workbook, .xlsx only", compact = false, disabled = false, id }) => {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files && e.dataTransfer.files[0];
    if (dropped && !disabled) onFile(dropped);
  };

  const Icon = file ? FileSpreadsheet : UploadCloud;
  return (
    <>
      <button
        type="button"
        id={id}
        disabled={disabled}
        className={cx(styles.zone, compact && styles.compact, dragOver && styles.active, file && styles.filled)}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current && inputRef.current.click()}
      >
        <Icon className={styles.icon} aria-hidden="true" />
        <span className={styles.text}>
          <span className={styles.title}>{file ? file.name : prompt || "Drag & drop the .xlsx here, or click to choose a file"}</span>
          <span className={styles.meta}>{file ? `${fileSize(file.size)} · click to choose another file` : hint}</span>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => onFile((e.target.files && e.target.files[0]) || null)}
      />
    </>
  );
};

export default FileDropZone;
