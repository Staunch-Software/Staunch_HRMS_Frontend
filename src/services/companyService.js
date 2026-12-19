// Company codes for the mobile app (SaaS). A build with
// REACT_APP_DISCOVERY_URL (e.g. https://app.staunchhrms.com/api/discover)
// asks for a company code on first launch, looks it up there and talks to
// that company's API from then on. Without it the app keeps its single
// build-time server, as before.
import { setApiBaseUrl } from "./apiClient";
import { logout } from "./authService";
import { readQueue } from "./mobileAttendance/queue";
import { storeSet } from "./mobileAttendance/native";

const DISCOVERY_URL = (process.env.REACT_APP_DISCOVERY_URL || "").replace(/\/+$/, "");
const COMPANY_KEY = "staunch_company";
// Per-company data the attendance screen keeps on the phone. The device's own
// id (hrms_device_uuid) is kept: it identifies the phone, not the company.
const COMPANY_SCOPED_KEYS = ["hrms_mobile_device", "hrms_mobile_config", "hrms_time_anchor", "hrms_punch_queue"];

export const companyCodesEnabled = () => Boolean(DISCOVERY_URL);

export const getCompany = () => {
  try {
    return JSON.parse(window.localStorage.getItem(COMPANY_KEY) || "null");
  } catch {
    return null;
  }
};

export const needsCompany = () => companyCodesEnabled() && !getCompany();

export const discoverCompany = async (code) => {
  const clean = String(code || "").trim().toLowerCase();
  let response;
  try {
    response = await fetch(`${DISCOVERY_URL}/${encodeURIComponent(clean)}`, { headers: { Accept: "application/json" } });
  } catch {
    throw new Error("Could not reach Staunch HRMS. Check your internet connection and try again.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || "Could not check the company code. Try again.");
  return body;
};

export const saveCompany = (company) => {
  window.localStorage.setItem(COMPANY_KEY, JSON.stringify(company));
  setApiBaseUrl(company.api_base_url);
};

// Refuses while punches taken offline are still waiting to upload: they belong
// to the current company and would otherwise be lost.
export const pendingPunches = async () => (await readQueue()).filter((item) => item.status === "queued").length;

export const clearCompany = async () => {
  logout();
  await Promise.all(COMPANY_SCOPED_KEYS.map((key) => storeSet(key, null)));
  window.localStorage.removeItem(COMPANY_KEY);
  setApiBaseUrl("");
};

// Sign out of this company and go back to the company-code screen.
export const changeCompany = async () => {
  const waiting = await pendingPunches();
  if (waiting) {
    window.alert(`${waiting} attendance ${waiting === 1 ? "punch is" : "punches are"} still waiting to upload. `
      + "Connect to the internet and open Mark attendance so they upload, then change company.");
    return;
  }
  if (!window.confirm("Change company? You will be signed out on this phone.")) return;
  await clearCompany();
  window.location.replace("/company");
};
