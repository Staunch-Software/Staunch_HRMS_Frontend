import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, Building2, ChevronDown, Lock, LogOut } from "lucide-react";
import styles from "./ProfileMenu.module.css";
import Avatar from "../../ui/Avatar";
import { changeCompany, companyCodesEnabled, getCompany } from "../../services/companyService";

export const displayName = (user) => user?.employee_name || user?.username || "User";

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : null;

const roleLabel = (role) => (role === "HR" ? "HR" : "Employee");

// links: [{ to, label, icon }] shown between the account details and Logout.
const ProfileMenu = ({ user, links = [], onLogout }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const name = displayName(user);

  useEffect(() => {
    if (!open) return undefined;
    const onMouseDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const employee = user?.employee_id
    ? `${user.employee_name || "Employee"}${user.employee_code ? ` (${user.employee_code})` : ""}`
    : "Not linked";
  const signedIn = formatDateTime(user?.last_login_at);
  const company = companyCodesEnabled() ? getCompany() : null;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Avatar name={name} size="md" title="" />
        <span className={styles.triggerText}>
          <span className={styles.triggerName}>{name}</span>
          <span className={styles.triggerSub}>{roleLabel(user?.role)}</span>
        </span>
        <ChevronDown className={styles.caret} aria-hidden="true" />
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.header}>
            <Avatar name={name} size="xl" title="" />
            <div className={styles.headerText}>
              <div className={styles.name}>{name}</div>
              <span className={user?.role === "HR" ? styles.roleHr : styles.roleEmployee}>
                {roleLabel(user?.role)}
              </span>
            </div>
          </div>

          <div className={styles.sectionLabel}>My account</div>
          <dl className={styles.details}>
            <dt>Username</dt>
            <dd>{user?.username || "-"}</dd>
            <dt>Role</dt>
            <dd>{roleLabel(user?.role)}</dd>
            <dt>Employee</dt>
            <dd>{employee}</dd>
            {signedIn && (
              <>
                <dt>Signed in</dt>
                <dd>{signedIn}</dd>
              </>
            )}
            {company && (
              <>
                <dt>Company</dt>
                <dd>{company.name}</dd>
              </>
            )}
          </dl>

          <div className={styles.actions}>
            {links.map((link) => {
              const Icon = link.icon === "swap" ? ArrowLeftRight : Lock;
              return (
                <Link key={link.to} to={link.to} className={styles.action} role="menuitem" onClick={() => setOpen(false)}>
                  <Icon className={styles.actionIcon} aria-hidden="true" />
                  {link.label}
                </Link>
              );
            })}
            {company && (
              <button type="button" className={styles.action} role="menuitem" onClick={changeCompany}>
                <Building2 className={styles.actionIcon} aria-hidden="true" />
                Change company
              </button>
            )}
            <button type="button" className={`${styles.action} ${styles.logout}`} role="menuitem" onClick={onLogout}>
              <LogOut className={styles.actionIcon} aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
