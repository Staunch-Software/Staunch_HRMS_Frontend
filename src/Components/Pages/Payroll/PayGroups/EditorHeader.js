import React from "react";
import { BookOpen, Calculator, CheckCircle2, CircleAlert, Loader2, Save } from "lucide-react";
import { Badge, Button, PageHeader, StatusPill, formatNumber } from "../../../../ui";
import { PAY_GROUPS_PATH } from "../PayGroupsPage";
import styles from "./PayGroups.module.css";

const ValidityBadge = ({ validation }) => {
  if (validation.checking) {
    return <Badge tone="neutral" icon={Loader2}>Checking...</Badge>;
  }
  if (validation.failed) return <Badge tone="warning" icon={CircleAlert}>Not checked</Badge>;
  return validation.valid ? (
    <Badge tone="success" icon={CheckCircle2}>No errors</Badge>
  ) : (
    <Badge tone="danger" icon={CircleAlert}>
      {validation.errors.length} error{validation.errors.length === 1 ? "" : "s"}
    </Badge>
  );
};

const EditorHeader = ({ group, name, dirty, validation, saving, onReference, onTest, onSave }) => (
  <PageHeader
    breadcrumbs={[{ label: "Pay groups", to: PAY_GROUPS_PATH }, { label: group.code }]}
    title={name || group.name}
    actions={
      <>
        <Button iconLeft={BookOpen} onClick={onReference}>Formula reference</Button>
        <Button iconLeft={Calculator} onClick={onTest}>Test</Button>
        <Button variant="primary" iconLeft={Save} onClick={onSave} disabled={!dirty || saving} loading={saving}>
          Save
        </Button>
      </>
    }
  >
    <div className={styles.headerMeta}>
      <span className={styles.codeText}>{group.code}</span>
      <span>Version {group.version}</span>
      <span>{formatNumber(group.employeesCount)} employee{group.employeesCount === 1 ? "" : "s"}</span>
      <StatusPill status={group.isActive ? "Active" : "Inactive"} size="sm" />
      <ValidityBadge validation={validation} />
      {dirty && <Badge tone="warning" dot>Unsaved changes</Badge>}
    </div>
  </PageHeader>
);

export default EditorHeader;
