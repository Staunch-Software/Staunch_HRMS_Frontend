// Left sub-navigation of the Settings area (a scrollable chip row on small screens).
import React from "react";
import { NavLink } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { SETTINGS_GROUPS } from "../navConfig";
import { cx } from "../../../ui/utils";
import { filterSections, useSite } from "../../../services/siteService";
import styles from "./SettingsPage.module.css";

const SettingsSubNav = () => {
  const groups = filterSections(SETTINGS_GROUPS, useSite());
  return (
  <nav className={styles.subNav} aria-label="Settings sections">
    <div className={styles.subNavTitle}>
      <Settings2 aria-hidden="true" />
      Settings
    </div>
    <div className={styles.groups}>
      {groups.map((group) => (
        <div key={group.label} className={styles.group} role="group" aria-labelledby={`settings-group-${group.label}`}>
          <div id={`settings-group-${group.label}`} className={styles.groupLabel}>
            {group.label}
          </div>
          <ul className={styles.groupList}>
            {group.items.map((item) => (
              <li key={item.path}>
                <NavLink to={item.path} end={Boolean(item.exactPath)} className={({ isActive }) => cx(styles.subLink, isActive && styles.subLinkActive)}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </nav>
  );
};

export default SettingsSubNav;
