// Titled block of fields used by the payroll setup forms (pay schedule, salary component).
import React from "react";
import { FormGrid } from "../../Shared/FormLayout";
import styles from "./SetupFormSection.module.css";

const SetupFormSection = ({ title, description, columns = 2, children }) => (
  <section className={styles.section}>
    <div className={styles.head}>
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.description}>{description}</p>}
    </div>
    <FormGrid columns={columns}>{children}</FormGrid>
  </section>
);

export default SetupFormSection;
