// Shown across the HR app while a Staunch support session is open, so it
// is always clear that the person at the screen is Staunch support.
import React from "react";
import { useNavigate } from "react-router-dom";
import { LifeBuoy } from "lucide-react";
import { Button, formatTime } from "../../ui";
import { getStoredUser, logout } from "../../services/authService";
import styles from "./Support.module.css";

const SupportBanner = () => {
  const navigate = useNavigate();
  const support = getStoredUser()?.support;
  if (!support) return null;
  const end = () => {
    logout();
    navigate("/login");
  };
  return (
    <div className={styles.banner} role="status">
      <LifeBuoy aria-hidden="true" className={styles.icon} />
      <span>
        Staunch support session{support.staff ? ` (${support.staff})` : ""},{" "}
        {support.read_only ? "read-only" : "changes allowed"}, ends at {formatTime(support.expires_at)}.
      </span>
      <Button size="sm" variant="ghost" onClick={end}>End session</Button>
    </div>
  );
};

export default SupportBanner;
