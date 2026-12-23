import React from "react";
import { Link } from "react-router-dom";
import { CalendarRange, Upload, UserPlus, Wallet } from "lucide-react";
import styles from "../Dashboard.module.css";
import { isPathHidden } from "../../../services/siteService";
import Card from "../../../ui/Card";

const ACTIONS = [
  { to: "/app/payroll/run-payroll", label: "Run payroll", text: "Calculate a pay group", icon: Wallet },
  { to: "/app/attendance/monthly-summary", label: "Process attendance", text: "Close the month", icon: CalendarRange },
  { to: "/app/employee/add", label: "Add employee", text: "New joiner details", icon: UserPlus },
  { to: "/app/attendance/attendance-log", label: "Upload attendance", text: "Daily or muster sheet", icon: Upload },
];

const QuickActions = ({ site }) => (
  <Card title="Quick actions">
    <div className={styles.actions}>
      {ACTIONS.filter(action => !isPathHidden(action.to, site)).map(({ to, label, text, icon: Icon }) => (
        <Link key={to} to={to} className={styles.action}>
          <span className={styles.actionIcon}>
            <Icon aria-hidden="true" />
          </span>
          <span className={styles.actionLabel}>{label}</span>
          <span className={styles.actionText}>{text}</span>
        </Link>
      ))}
    </div>
  </Card>
);

export default QuickActions;
