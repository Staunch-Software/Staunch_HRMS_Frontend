import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { SETTINGS_GROUPS, isItemActive } from "../navConfig";
import { filterSections, useSite } from "../../../services/siteService";
import styles from "./SettingsPage.module.css";

export default function SettingsSubNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const groups = filterSections(SETTINGS_GROUPS, useSite());
  const active = groups.find(group => group.items.some(item => isItemActive(item, pathname)));
  const current = active?.items.find(item => isItemActive(item, pathname));
  if (!groups.length) return null;
  return <nav className={styles.subNav} aria-label="Settings sections">
    <Settings2 size={18} aria-hidden="true"/>
    <select aria-label="Settings category" value={active?.label || ""} onChange={e=>{
      const next = groups.find(group=>group.label === e.target.value);
      if (next) navigate(next.items[0].path);
    }}>
      {!active && <option value="">Choose category</option>}
      {groups.map(group=><option key={group.label}>{group.label}</option>)}
    </select>
    {active && active.items.length > 1 &&
      <select aria-label="Settings page" value={current?.path} onChange={e=>navigate(e.target.value)}>
        {active.items.map(item=><option key={item.path} value={item.path}>{item.label}</option>)}
      </select>}
  </nav>;
}
