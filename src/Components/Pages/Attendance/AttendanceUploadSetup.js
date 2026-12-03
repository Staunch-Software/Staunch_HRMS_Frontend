// Step 1 of the upload: kind, month, template and the file.
import React, { useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud } from "lucide-react";
import styles from "./AttendanceUploadModal.module.css";
import RadioGroup from "../../../ui/RadioGroup";
import FormField from "../../../ui/FormField";
import TextInput from "../../../ui/TextInput";
import ImportFormatGuide from "../../Shared/ImportFormatGuide";
import { ATTENDANCE_FORMATS } from "../../Shared/importFormats";
import { cx } from "../../../ui/utils";
import { KINDS } from "./attendanceUploadUtils";

const KIND_OPTIONS = KINDS.map((k) => ({ value: k.value, label: k.label, description: k.hint }));

const AttendanceUploadSetup = ({ kind, onKind, month, onMonth, file, onFile, onTemplate }) => {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const kindInfo = KINDS.find((k) => k.value === kind);

  return (
    <div className={styles.stack}>
      <RadioGroup label="What are you uploading?" variant="cards" direction="row" options={KIND_OPTIONS} value={kind} onChange={onKind} />
      <div className={styles.monthRow}>
        <FormField label="Month" required className={styles.monthField}>
          <TextInput type="month" value={month} onChange={(e) => onMonth(e.target.value)} />
        </FormField>
      </div>
      <ImportFormatGuide key={kind} spec={ATTENDANCE_FORMATS[kind]} onTemplate={onTemplate} templateDisabled={!month}
        templateLabel={`Download ${kindInfo.label.toLowerCase()} template`} />
      <div
        role="button"
        tabIndex={0}
        aria-label="Choose the .xlsx file"
        className={cx(styles.dropZone, dragOver && styles.dropZoneActive, file && styles.dropZoneFilled)}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const dropped = e.dataTransfer.files && e.dataTransfer.files[0];
          if (dropped) onFile(dropped);
        }}
        onClick={() => fileInputRef.current && fileInputRef.current.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current && fileInputRef.current.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          className={styles.hiddenInput}
          onChange={(e) => onFile(e.target.files && e.target.files[0])}
        />
        <span className={styles.dropIcon}>{file ? <FileSpreadsheet aria-hidden="true" /> : <UploadCloud aria-hidden="true" />}</span>
        {file ? (
          <>
            <span className={styles.dropTitle}>{file.name}</span>
            <span className={styles.dropHint}>Click to choose a different file</span>
          </>
        ) : (
          <>
            <span className={styles.dropTitle}>Drag &amp; drop the .xlsx here</span>
            <span className={styles.dropHint}>or click to choose a file</span>
          </>
        )}
      </div>
    </div>
  );
};

export default AttendanceUploadSetup;
