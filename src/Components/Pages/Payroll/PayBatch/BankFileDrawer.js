import React from "react";
import { FilePlus2 } from "lucide-react";
import { Alert, Button, Drawer, FormField, KeyValue, Select, Skeleton, StatusPill, formatDate } from "../../../../ui";
import BankFileHistoryPanel from "../BankFileHistoryPanel";
import RunSourceBadge from "../RunSourceBadge";
import { money, periodLabel } from "../runFormat";
import styles from "../PayBatchPage.module.css";

export const FORMAT_OPTIONS = [
  { value: "generic_neft_xlsx_v1", label: "Generic NEFT/RTGS (placeholder, not ICICI-verified)" },
  { value: "icici_bulk_salary_txt_v1", label: "ICICI Bulk Salary (.txt), real ICICI format" },
];

const IssueList = ({ items }) => (
  <ul className={styles.issueList}>
    {items.map((item, idx) => (
      <li key={idx}>{item}</li>
    ))}
  </ul>
);

const BankFileDrawer = ({
  run,
  scheduleName,
  formatKey,
  onFormatChange,
  generating,
  generationError,
  onGenerate,
  batches,
  loadingBatches,
  iciciConfigStatus,
  onBatchUpdated,
  onClose,
}) => (
  <Drawer
    open={Boolean(run)}
    onClose={onClose}
    size="lg"
    title={run ? `Bank file · Run #${run.id}` : ""}
    subtitle={run ? periodLabel(run.periodStart, run.periodEnd) : ""}
    footer={<Button onClick={onClose}>Close</Button>}
  >
    {run && (
      <div className={styles.drawerStack}>
        <div className={styles.summary}>
          <KeyValue
            columns={2}
            items={[
              { label: "Pay schedule", value: scheduleName(run.payScheduleId) },
              { label: "Pay date", value: formatDate(run.payDate) },
              { label: "Net pay", value: money(run.totalNet) },
              {
                label: "Status",
                value: (
                  <span className={styles.statusCell}>
                    <StatusPill status={run.status} size="sm" />
                    <RunSourceBadge source={run.source} />
                  </span>
                ),
              },
            ]}
          />
        </div>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Generate a new bank file</h3>
          <div className={styles.generateRow}>
            <FormField label="Format" className={styles.formatField}>
              <Select options={FORMAT_OPTIONS} value={formatKey} onChange={(v) => v && onFormatChange(v)} isSearchable={false} />
            </FormField>
            <Button variant="primary" iconLeft={FilePlus2} loading={generating} onClick={() => onGenerate(run.id)}>
              Generate
            </Button>
          </div>
          {generationError && (
            <Alert tone="danger" title={generationError.message}>
              {generationError.issues.length > 0 && <IssueList items={generationError.issues} />}
            </Alert>
          )}
          {generationError && generationError.warnings.length > 0 && (
            <Alert tone="warning" title="Warning - not blocking">
              <IssueList items={generationError.warnings} />
            </Alert>
          )}
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Generation history</h3>
          {loadingBatches ? (
            <Skeleton lines={4} />
          ) : (
            <BankFileHistoryPanel
              batches={batches}
              runId={run.id}
              iciciConfigStatus={iciciConfigStatus}
              onBatchUpdated={onBatchUpdated}
            />
          )}
        </section>
      </div>
    )}
  </Drawer>
);

export default BankFileDrawer;
