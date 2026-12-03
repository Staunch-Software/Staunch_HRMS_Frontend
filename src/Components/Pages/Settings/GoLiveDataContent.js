// Settings > Payroll > Go-live data: the four Excel imports that load a new
// server, in order (employees, pay profiles, opening salary/TDS, opening
// leave balances), plus the employee master export.
import React, { useState } from "react";
import { CalendarDays, Download, IndianRupee, ReceiptText, Upload, Users } from "lucide-react";
import { Alert, Button, Card, Page, PageHeader, useToast } from "../../../ui";
import { dataImportApiService } from "../../../services/dataImportApiService";
import DataImportModal from "../../Shared/DataImportModal";
import EmployeeImportModal from "../Employee/EmployeeImportModal";
import { LEAVE_OPENING_FORMAT, OPENING_YTD_FORMAT, PAY_PROFILE_FORMAT } from "../../Shared/importFormats";
import styles from "./GoLiveData.module.css";

const STEPS = [
  {
    key: "employees",
    icon: Users,
    title: "Employees",
    text: "Every employee with personal, statutory and bank details. Departments, designations and locations "
      + "are created as needed. Reporting managers are linked by Employee ID.",
  },
  {
    key: "pay-profiles",
    icon: IndianRupee,
    title: "Pay profiles",
    text: "Each employee's pay group, effective date and salary or day wage. Payroll runs use these.",
    spec: PAY_PROFILE_FORMAT,
  },
  {
    key: "opening-ytd",
    icon: ReceiptText,
    title: "Opening salary and TDS",
    text: "Gross salary paid and TDS deducted this financial year before payroll moved here, so the monthly TDS "
      + "for the rest of the year is right.",
    spec: OPENING_YTD_FORMAT,
  },
  {
    key: "leave-opening",
    icon: CalendarDays,
    title: "Opening leave balances",
    text: "The leave each employee has left today. The template comes filled with the balances in the system now.",
    spec: LEAVE_OPENING_FORMAT,
  },
];

const GoLiveDataContent = () => {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [done, setDone] = useState({});

  const exportEmployees = async () => {
    setExporting(true);
    try {
      await dataImportApiService.downloadEmployeeExport();
      toast.success("Employee master downloaded. It holds full PAN, Aadhaar and bank numbers: keep it private.");
    } catch (err) {
      toast.error(err.message || "Could not download the employee master.");
    } finally {
      setExporting(false);
    }
  };

  const step = STEPS.find((s) => s.key === open);
  const finished = (key) => setDone((d) => ({ ...d, [key]: true }));

  return (
    <Page>
      <PageHeader subtitle="Load employees and payroll history from Excel when the system goes live. Do the steps in order; each one shows a preview and saves nothing until you confirm." />

      <Alert tone="info" title="Before you start">
        Each import can be uploaded again: rows that already match show as Unchanged. Department managers and
        employee logins are set on their own pages after the import.
      </Alert>

      <div className={styles.steps}>
        {STEPS.map((s, index) => {
          const Icon = s.icon;
          return (
            <Card key={s.key}>
              <div className={styles.step}>
                <span className={styles.number}>{index + 1}</span>
                <div className={styles.body}>
                  <h3 className={styles.title}><Icon size={16} aria-hidden="true" /> {s.title}</h3>
                  <p className={styles.text}>{s.text}</p>
                  {done[s.key] && <p className={styles.done}>Imported in this session.</p>}
                </div>
                <div className={styles.actions}>
                  {s.key === "employees" && (
                    <Button iconLeft={Download} onClick={exportEmployees} loading={exporting}>Export current</Button>
                  )}
                  <Button variant="primary" iconLeft={Upload} onClick={() => setOpen(s.key)}>Import</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {open === "employees" && (
        <EmployeeImportModal onClose={() => setOpen(null)} onImported={() => finished("employees")} />
      )}
      {step && step.spec && (
        <DataImportModal kind={step.key} title={step.title} spec={step.spec} onClose={() => setOpen(null)}
          onImported={() => finished(step.key)} />
      )}
    </Page>
  );
};

export default GoLiveDataContent;
