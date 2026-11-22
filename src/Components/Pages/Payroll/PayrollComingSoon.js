// Payroll pages that are not built yet.
import React from "react";
import { Banknote, FileSpreadsheet, HandCoins, Wallet } from "lucide-react";
import { Button, Card, EmptyState, Page, PageHeader } from "../../../ui";

const ComingSoon = ({ icon, subtitle, title, text }) => (
  <Page>
    <PageHeader subtitle={subtitle} />
    <Card>
      <EmptyState
        icon={icon}
        title={title}
        text={text}
        action={<Button iconLeft={Wallet} to="/app/payroll/run-payroll">Go to Run Payroll</Button>}
      />
    </Card>
  </Page>
);

export const PayrollSummaryPage = () => (
  <ComingSoon
    icon={FileSpreadsheet}
    subtitle="Month-by-month payroll totals across pay groups."
    title="Payroll summary is coming soon"
    text="Until then, each payroll run shows its gross, deductions, TDS and net pay on its detail page."
  />
);

export const AdvanceSalaryPage = () => (
  <ComingSoon
    icon={HandCoins}
    subtitle="Salary advances and their recovery."
    title="Advance salary is coming soon"
    text="For now, enter an advance or loan recovery as a monthly input (Other advance or Loan); the payroll run deducts it."
  />
);

export const FinalSettlementsPage = () => (
  <ComingSoon
    icon={Banknote}
    subtitle="Full and final settlement for employees who leave."
    title="Final settlements are coming soon"
    text="Settlements will bring together the last salary, leave encashment and recoveries in one place."
  />
);
