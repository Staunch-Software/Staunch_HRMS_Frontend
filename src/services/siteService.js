// Which modules this company has switched on (set by Staunch in the provider
// console). Menus of a module that is off are hidden; its APIs answer 403.
// Until /site answers, and if it fails, every menu shows.
import { useEffect, useState } from "react";
import { apiGet } from "./apiClient";

const MODULE_PATHS = {
  payroll: [
    "/app/payroll", "/app/settings/payroll", "/app/appointment-letters", "/app/bank-change",
    "/app/resignation/final-settlement", "/portal/payslips", "/portal/appointment-letters", "/portal/bank-change",
    "/portal/bank-change-requests",
  ],
  leave: [
    "/app/leave", "/app/settings/leave", "/portal/apply-leave", "/portal/apply-permission", "/portal/apply-wfh",
    "/portal/leave-balance", "/portal/team-calendar",
  ],
  attendance: [
    "/app/attendance", "/app/shifts", "/app/settings/attendance", "/portal/attendance", "/portal/mark-attendance",
    "/portal/missed-punch",
  ],
  recruitment: ["/app/recruitment", "/app/settings/recruitment", "/portal/hiring-requests", "/portal/interviews"],
};

let cached = null;
let pending = null;

const load = () => {
  if (!pending) {
    pending = apiGet("/site")
      .then((site) => {
        cached = site;
        return site;
      })
      .catch(() => {
        pending = null;
        return null;
      });
  }
  return pending;
};

// enabled=false (provider console): no request, nothing hidden.
export const useSite = (enabled = true) => {
  const [site, setSite] = useState(enabled ? cached : null);
  useEffect(() => {
    let alive = true;
    if (enabled && !cached) load().then((value) => alive && value && setSite(value));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return enabled ? site : null;
};

const under = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

// True when the page at `path` belongs to a module the company has off.
export const isPathHidden = (path, site) => {
  if (!site || !Array.isArray(site.modules) || !path) return false;
  return Object.entries(MODULE_PATHS).some(
    ([module, prefixes]) => !site.modules.includes(module) && prefixes.some((prefix) => under(path, prefix))
  );
};

export const isModuleOff = (module, site) =>
  Boolean(site && Array.isArray(site.modules) && !site.modules.includes(module));

export const filterItems = (items, site) => (items || []).filter((item) => !isPathHidden(item.path, site));

export const filterSections = (sections, site) =>
  (sections || [])
    .map((section) => ({ ...section, items: filterItems(section.items, site) }))
    .filter((section) => section.items.length > 0);
