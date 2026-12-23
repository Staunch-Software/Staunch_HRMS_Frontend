import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Building2, Briefcase, CalendarDays, MapPin, Menu, Plus, UserPlus } from "lucide-react";
import styles from "./TopSection.module.css";
import NotificationBell from "../Shared/NotificationBell";
import ProfileMenu from "../Shared/ProfileMenu";
import PageSearch from "./PageSearch";
import Button from "../../ui/Button";
import Dropdown from "../../ui/Dropdown";
import IconButton from "../../ui/IconButton";
import { canUsePortal, fetchCurrentUser, getStoredUser, logout } from "../../services/authService";
import { getPageMeta } from "./navConfig";

const ADD_OPTIONS = [
  { label: "Add Employee", to: "/app/employee/add", icon: UserPlus },
  { label: "Add Department", to: "/app/organisation/departments/add", icon: Building2 },
  { label: "Add Designation", to: "/app/organisation/designations/add", icon: Briefcase },
  { label: "Add Work Location", to: "/app/organisation/locations?add=1", icon: MapPin },
];

const formatNow = (now) => ({
  date: now.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }),
  time: now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
});

/** Live "Mon, 16 Nov 2026 · 2:45 pm" chip; refreshes every 30 s. */
export const DateChip = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const { date, time } = formatNow(now);
  return (
    <span className={styles.dateChip} title="Today">
      <CalendarDays className={styles.dateIcon} aria-hidden="true" />
      <span>{date}</span>
      <span aria-hidden="true">·</span>
      <span className={styles.dateTime}>{time}</span>
    </span>
  );
};

/** Hamburger (below 1024px) + page title with its section. */
export const TopTitle = ({ title, section, onOpenMenu }) => (
  <>
    <IconButton icon={Menu} label="Open menu" variant="secondary" className={styles.menuButton} onClick={onOpenMenu} />
    <div className={styles.titleBlock}>
      {section && section !== title && <span className={styles.section}>{section}</span>}
      <h1 className={styles.title}>{title}</h1>
    </div>
  </>
);

const TopSection = ({ onOpenMenu, recruiter = false }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [user, setUser] = useState(getStoredUser);
  const { title, section } = getPageMeta(pathname);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = title === "Staunch HRMS" ? title : `${title} · Staunch HRMS`;
  }, [title]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const profileLinks = [{ to: "/app/account/change-password", label: "Change password", icon: "lock" }];
  if (canUsePortal(user)) profileLinks.push({ to: "/portal", label: "Open employee portal", icon: "swap" });

  return (
    <header className={styles.topSection}>
      <TopTitle title={title} section={section} onOpenMenu={onOpenMenu} />
      <div className={styles.right}>
        <PageSearch recruiter={recruiter} />
        <Dropdown
          items={ADD_OPTIONS}
          trigger={
            <Button variant="primary" iconLeft={Plus} aria-label="Add new">
              <span className={styles.addLabel}>Add new</span>
            </Button>
          }
        />
        <span className={styles.divider} aria-hidden="true" />
        <NotificationBell />
        <ProfileMenu user={user} links={profileLinks} onLogout={handleLogout} />
      </div>
    </header>
  );
};

export default TopSection;
