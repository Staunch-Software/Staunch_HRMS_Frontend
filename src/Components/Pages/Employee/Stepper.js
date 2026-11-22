// Horizontal wizard stepper (display only). Collapses to "Step n of N" + progress bar on phones.
import React from "react";
import { Check } from "lucide-react";
import { cx } from "../../../ui/utils";
import styles from "./Stepper.module.css";

const Stepper = ({ steps, currentStepIndex }) => {
  const progress = steps.length > 1 ? (currentStepIndex / (steps.length - 1)) * 100 : 100;
  return (
    <nav className={styles.stepper} aria-label="Progress">
      <ol className={styles.list}>
        {steps.map((label, index) => {
          const completed = index < currentStepIndex;
          const active = index === currentStepIndex;
          return (
            <li
              key={label}
              className={cx(styles.item, completed && styles.completed, active && styles.active)}
              aria-current={active ? "step" : undefined}
            >
              <span className={styles.circle}>
                {completed ? <Check aria-hidden="true" /> : index + 1}
              </span>
              <span className={styles.label}>
                {label}
                {completed && <span className="sr-only"> (completed)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className={styles.compact}>
        <div className={styles.compactText}>
          <span className={styles.compactStep}>
            Step {currentStepIndex + 1} of {steps.length}
          </span>
          <span className={styles.compactLabel}>{steps[currentStepIndex]}</span>
        </div>
        <div className={styles.bar}>
          <span className={styles.barFill} style={{ width: `${progress}%` }} />
        </div>
      </div>
    </nav>
  );
};

export default Stepper;
