// Building blocks for the Add/Edit Employee wizard steps, so every step looks the same.
//
//   <WizardStep onSubmit={handleNext /* optional: Enter key + submit button */}
//               footer={<StepFooter onBack={onBack} onNext={handleNextClick} />}>
//     <StepSection title="Pay group" subtitle="How this employee is paid">
//       <FormField label="Pay group" required error={errors.payGroupId}><Select ... /></FormField>
//       <FullRow>...</FullRow>            // from ../../Shared/FormLayout, spans both columns
//     </StepSection>
//   </WizardStep>
//
// StepSection lays its children out in a 2-column FormGrid (1 column on mobile);
// pass columns={3} or grid={false} for a custom body. StepFooter renders the sticky
// action bar: Cancel (if onCancel), Back (if onBack) and the primary button
// (`submit` makes it a submit button for WizardStep's onSubmit; `final` shows a check icon).
import React from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import Card from "../../../ui/Card";
import Button from "../../../ui/Button";
import { FormGrid, StickyActions } from "../../Shared/FormLayout";
import styles from "./WizardStep.module.css";

export const WizardStep = ({ onSubmit, footer, children }) => (
  <form
    className={styles.step}
    noValidate
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.(e);
    }}
  >
    {children}
    {footer}
  </form>
);

export const StepSection = ({ title, subtitle, actions, columns = 2, grid = true, children }) => (
  <Card title={title} subtitle={subtitle} actions={actions}>
    {grid ? <FormGrid columns={columns}>{children}</FormGrid> : children}
  </Card>
);

export const StepFooter = ({
  onBack,
  onCancel,
  onNext,
  nextLabel = "Save & continue",
  submit = false,
  final = false,
  loading = false,
  note = "Fields marked * are required.",
}) => (
  <StickyActions start={note}>
    {onCancel && (
      <Button variant="ghost" onClick={onCancel} disabled={loading}>
        Cancel
      </Button>
    )}
    {onBack && (
      <Button iconLeft={ChevronLeft} onClick={onBack} disabled={loading}>
        Back
      </Button>
    )}
    <Button
      variant="primary"
      type={submit ? "submit" : "button"}
      onClick={submit ? undefined : onNext}
      loading={loading}
      iconLeft={final ? Check : undefined}
      iconRight={final ? undefined : ChevronRight}
    >
      {nextLabel}
    </Button>
  </StickyActions>
);
