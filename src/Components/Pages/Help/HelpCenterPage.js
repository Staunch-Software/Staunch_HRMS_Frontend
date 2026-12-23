// Help & support (/app/help): task guides, common questions and how to get help.
import React from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown, ChevronRight, ClipboardList, FileSpreadsheet, KeyRound, LifeBuoy, Search, UserPlus, Wallet, CalendarRange,
} from "lucide-react";
import { Card, Grid, Page, PageHeader } from "../../../ui";
import { isPathHidden, useSite } from "../../../services/siteService";
import styles from "./HelpCenterPage.module.css";

const GUIDES = [
  { to: "/app/employee/add", icon: UserPlus, title: "Add an employee", text: "Five short steps: basics, salary, personal, statutory and bank details." },
  { to: "/app/employee", icon: FileSpreadsheet, title: "Import the employee master", text: "Employees > Import from Excel. Review the preview before anything is saved." },
  { to: "/app/attendance/attendance-log", icon: ClipboardList, title: "Upload attendance", text: "Upload daily punches or a muster sheet for the month." },
  { to: "/app/attendance/monthly-summary", icon: CalendarRange, title: "Process the month", text: "Close attendance for the month so payroll uses the final days." },
  { to: "/app/payroll/run-payroll", icon: Wallet, title: "Run payroll", text: "Calculate a pay group and review the run before approval." },
  { to: "/app/settings/users/employee-logins", icon: KeyRound, title: "Give employees portal access", text: "Create logins; each gets a one-time temporary password." },
];

const FAQS = [
  {
    q: "How do I add many employees at once?",
    a: "Open Employees and choose Import from Excel. Upload the employee master workbook; the preview shows which employees are new, updated or skipped, and nothing is saved until you confirm the import.",
  },
  {
    q: "Why is an employee missing from a payroll run?",
    a: "Check that the employee is Active, has a pay group on the Salary Details step of their record, and that attendance for the month has been processed in Monthly Summary.",
  },
  {
    q: "How are late marks turned into deductions?",
    a: "Settings > Attendance Rules sets the grace time and the number of free late marks per month. Each late mark beyond the free ones is deducted as Loss of Pay, not from the leave balance.",
  },
  {
    q: "How do employees sign in to the self-service portal?",
    a: "Create their login under Settings > Users & Access > Employee Logins. The username is the Employee ID, and the temporary password must be changed at first sign-in. Passwords are shown only once, so download or share them straight away.",
  },
  {
    q: "Can I change a month's Saturday off after processing attendance?",
    a: "Yes. Pick the Saturday on the Saturday off tab of Attendance Rules, then process that month again in Monthly Summary so leave and attendance use the new day.",
  },
];

const HelpCenterPage = () => {
  const site = useSite();
  return (
  <Page>
    <PageHeader title="Help & support" subtitle="Guides for everyday HR tasks, answers to common questions and where to get help." />

    <Grid min={260} gap={16}>
      {GUIDES.filter(guide => !isPathHidden(guide.to, site)).map(({ to, icon: Icon, title, text }) => (
        <Link key={to} to={to} className={styles.guide}>
          <span className={styles.guideIcon}><Icon aria-hidden="true" /></span>
          <span className={styles.guideText}>
            <span className={styles.guideTitle}>{title}</span>
            <span className={styles.guideBody}>{text}</span>
          </span>
          <ChevronRight className={styles.guideArrow} aria-hidden="true" />
        </Link>
      ))}
    </Grid>

    <div className={styles.columns}>
      <Card title="Common questions" padding="none">
        <div className={styles.faqs}>
          {FAQS.map((item) => (
            <details key={item.q} className={styles.faq}>
              <summary className={styles.question}>
                {item.q}
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </summary>
              <p className={styles.answer}>{item.a}</p>
            </details>
          ))}
        </div>
      </Card>

      <div className={styles.side}>
        <Card>
          <div className={styles.support}>
            <span className={styles.supportIcon}><LifeBuoy aria-hidden="true" /></span>
            <h2 className={styles.supportTitle}>Still stuck?</h2>
            <p className={styles.supportText}>
              Contact your Staunch HRMS administrator or the Staunch support team. Mention the page you were on, what
              you were trying to do and any error message you saw - a screenshot helps.
            </p>
          </div>
        </Card>
        <Card title="Tips">
          <ul className={styles.tips}>
            <li>
              <Search aria-hidden="true" />
              <span>Choose a module in the sidebar or press <kbd className={styles.kbd}>/</kbd> to find a page. Press Escape to go back.</span>
            </li>
            <li>
              <ClipboardList aria-hidden="true" />
              <span>Lists can be sorted by clicking a column heading and filtered with the chips above the table.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  </Page>
  );
};

export default HelpCenterPage;
