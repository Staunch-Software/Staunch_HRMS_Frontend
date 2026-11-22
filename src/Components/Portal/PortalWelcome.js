// Portal home: greeting hero and quick actions.
import React from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CalendarPlus, Clock, House, ListChecks, Scale } from "lucide-react";
import styles from "./Portal.module.css";
import Avatar from "../../ui/Avatar";
import Button from "../../ui/Button";
import Card from "../../ui/Card";
import { formatDate } from "../../ui/format";

const greetingFor = (hour) => (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");

export const WelcomeHero = ({ name, subtitle }) => {
  const now = new Date();
  const first = (name || "").split(/\s+/)[0] || "there";
  return (
    <section className={styles.hero} aria-label="Welcome">
      <div className={styles.heroMain}>
        {name && <Avatar name={name} size="lg" className={styles.avatarRing} />}
        <div>
          <h2 className={styles.hello}>
            {greetingFor(now.getHours())}, {first}
          </h2>
          <p className={styles.helloSub}>
            {subtitle ? `${subtitle} · ` : ""}
            {formatDate(now, "long")}
          </p>
        </div>
      </div>
      <div className={styles.heroActions}>
        <Button to="/portal/apply-leave" variant="primary" iconLeft={CalendarPlus}>
          Apply leave
        </Button>
        <Button to="/portal/apply-permission" iconLeft={Clock}>
          Apply permission
        </Button>
      </div>
    </section>
  );
};

const ACTIONS = [
  { to: "/portal/apply-leave", label: "Apply leave", text: "Plan time off", icon: CalendarPlus },
  { to: "/portal/apply-permission", label: "Apply permission", text: "Late in or early out", icon: Clock },
  { to: "/portal/apply-wfh", label: "Request WFH", text: "Work from home", icon: House },
  { to: "/portal/attendance", label: "My attendance", text: "Days, lates and LOP", icon: CalendarCheck },
  { to: "/portal/requests", label: "My requests", text: "Track approvals", icon: ListChecks },
  { to: "/portal/leave-balance", label: "Leave balance", text: "Balances and holidays", icon: Scale },
];

export const QuickActions = () => (
  <Card title="Quick actions">
    <div className={styles.actions}>
      {ACTIONS.map(({ to, label, text, icon: Icon }) => (
        <Link key={to} to={to} className={styles.action}>
          <span className={styles.actionIcon}>
            <Icon aria-hidden="true" />
          </span>
          <span>
            <span className={styles.actionLabel}>{label}</span>
            <span className={styles.actionText}>{text}</span>
          </span>
        </Link>
      ))}
    </div>
  </Card>
);
