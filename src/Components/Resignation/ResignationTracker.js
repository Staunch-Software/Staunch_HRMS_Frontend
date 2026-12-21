// Visual progress tracker of a resignation / exit: one step per backend stage.
import React from "react";
import { Circle, CircleCheck, CircleDot, CircleMinus, CircleX, Hourglass } from "lucide-react";
import styles from "./ResignationTracker.module.css";
import { cx } from "../../ui";
import { formatDateTime, stageMeta } from "../../services/resignationApiService";

const ICONS = {
  COMPLETED: CircleCheck,
  ACTIVE: CircleDot,
  WAITING: Hourglass,
  REJECTED: CircleX,
  NOT_STARTED: Circle,
  SKIPPED: CircleMinus,
};

const TONE_CLASS = {
  success: styles.success,
  primary: styles.primary,
  warning: styles.warning,
  danger: styles.danger,
  neutral: styles.neutral,
};

const Step = ({ stage, isCurrent, isLast }) => {
  const meta = stageMeta(stage.status);
  const Icon = ICONS[stage.status] || Circle;
  const when = stage.completed_at ? formatDateTime(stage.completed_at) : "";
  const label = `${stage.label}: ${meta.label}${when ? `, ${when}` : ""}`;
  return (
    <li className={cx(styles.step, TONE_CLASS[meta.tone], isLast && styles.last)} aria-label={label}
      aria-current={isCurrent ? "step" : undefined}>
      <span className={styles.marker} aria-hidden="true"><Icon size={20} /></span>
      <div className={styles.body}>
        <div className={styles.head}>
          <span className={styles.title}>{stage.label}</span>
          <span className={styles.status}>{meta.label}</span>
        </div>
        {stage.detail && <p className={styles.detail}>{stage.detail}</p>}
        {(when || stage.actor_name) && (
          <p className={styles.meta}>
            {when && <span>{when}</span>}
            {stage.actor_name && <span>By {stage.actor_name}</span>}
          </p>
        )}
        {stage.remarks && <p className={styles.remarks}>&ldquo;{stage.remarks}&rdquo;</p>}
      </div>
    </li>
  );
};

const ResignationTracker = ({ stages = [], currentStage, className }) => {
  const done = stages.filter((s) => s.status === "COMPLETED" || s.status === "SKIPPED").length;
  return (
    <div className={cx(styles.tracker, className)}>
      {stages.length > 0 && (
        <p className={styles.summary}>{done} of {stages.length} stages completed or not applicable</p>
      )}
      <ol className={styles.list} aria-label="Resignation progress">
        {stages.map((stage, index) => (
          <Step key={stage.key} stage={stage} isCurrent={stage.key === currentStage}
            isLast={index === stages.length - 1} />
        ))}
      </ol>
    </div>
  );
};

export default ResignationTracker;
