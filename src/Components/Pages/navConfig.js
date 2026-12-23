// Navigation shared by the HR sidebar, the Organisation and Settings
// sub-navigation, the top-bar page title and the top-bar page search.
import {
  BadgeCheck, Banknote, Briefcase, Building2, CalendarCheck, CalendarClock, CalendarDays, CalendarRange, CircleHelp, CircleX, ClipboardCheck,
  ClipboardList, Clock, DoorOpen, FileBadge, FileSpreadsheet, FileText, Fingerprint, HandCoins, Handshake, Hourglass, House, Laptop, Landmark, Layers,
  LayoutDashboard, ListChecks, Mail, MapPin, Scale, Stamp, UserCheck, UserMinus, Users, Wallet,
  CalendarFold, Columns3, FileSignature, Globe2, Network, RadioTower, Settings2, Smartphone,
  UserRoundPlus, ShieldCheck, FolderCheck,
} from "lucide-react";

export const isPathActive = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

export const LEAVE_ATTENDANCE_ITEMS = [
  { path: "/app/attendance/attendance-log", label: "Attendance Log", icon: ClipboardList },
  { path: "/app/attendance/monthly-summary", label: "Monthly Summary", icon: CalendarRange },
  { path: "/app/shifts", label: "Shift Management", icon: CalendarClock },
  { path: "/app/attendance/mobile-punches", label: "Mobile Punches", icon: Smartphone },
  { path: "/app/leave", label: "Leave & Requests", icon: CalendarDays },
];

// Tabs of the Leave & Requests page (one sidebar item); listed for search.
export const LEAVE_TABS = [
  { path: "/app/leave/requests", label: "Leave Requests", icon: CalendarDays },
  { path: "/app/leave/permissions", label: "Permissions", icon: Clock },
  { path: "/app/leave/wfh", label: "WFH Requests", icon: House },
  { path: "/app/leave/missed-punches", label: "Missed Punches", icon: Fingerprint },
  { path: "/app/leave/register", label: "Leave Register", icon: ListChecks },
  { path: "/app/leave/balances", label: "Balances", icon: Scale },
  { path: "/app/leave/calendar", label: "Team Leave Calendar", icon: CalendarRange },
];

export const PAYROLL_ITEMS = [
  { path: "/app/payroll/run-payroll", label: "Run Payroll", icon: Wallet },
  { path: "/app/payroll/pay-batch", label: "Payroll Batch", icon: Layers },
  { path: "/app/payroll/summary", label: "Payroll Summary", icon: FileSpreadsheet },
  { path: "/app/payroll/advance-salary", label: "Advance Salary", icon: HandCoins },
  { path: "/app/payroll/final-settlements", label: "Final Settlements", icon: Banknote },
];

// The request lists are tabs of one page, so one sidebar item covers them.
export const RESIGNATION_TABS = [
  { path: "/app/resignation/pending-manager", label: "Pending Manager Approval", icon: UserCheck },
  { path: "/app/resignation/pending-hr", label: "Pending HR Approval", icon: Hourglass },
  { path: "/app/resignation/approved", label: "Approved Resignations", icon: BadgeCheck },
  { path: "/app/resignation/rejected", label: "Rejected Resignations", icon: CircleX },
  { path: "/app/resignation/completed", label: "Completed Exits", icon: UserMinus },
  { path: "/app/resignation/document-approvals", label: "Document Approval & Publishing", icon: Stamp },
];

export const RESIGNATION_ITEMS = [
  { path: "/app/resignation/all", label: "Resignation Requests", icon: DoorOpen,
    match: ["/app/resignation/request", ...RESIGNATION_TABS.map((tab) => tab.path)] },
  { path: "/app/resignation/notice-period", label: "Notice Period Management", icon: CalendarClock },
  { path: "/app/resignation/lwd-verification", label: "Last Working Day Verification", icon: CalendarCheck },
  { path: "/app/resignation/handover", label: "Handover Tracking", icon: Handshake },
  { path: "/app/resignation/asset-clearance", label: "Asset Clearance", icon: Laptop },
  { path: "/app/resignation/final-settlement", label: "Final Settlement Integration", icon: Banknote },
  { path: "/app/resignation/relieving-letters", label: "Relieving Letter Generation", icon: FileText },
  { path: "/app/resignation/experience-letters", label: "Experience Letter Generation", icon: FileBadge },
];

export const BANK_CHANGE_ITEMS = [
  { path: "/app/bank-change", label: "Bank Change Requests", icon: Landmark },
];

// Tabs of the Bank Change Requests page (one sidebar item); listed for search.
export const BANK_CHANGE_TABS = [
  { path: "/app/bank-change/pending", label: "Pending Bank Change Requests", icon: Hourglass },
  { path: "/app/bank-change/approved", label: "Approved Bank Change Requests", icon: BadgeCheck },
  { path: "/app/bank-change/rejected", label: "Rejected Bank Change Requests", icon: CircleX },
];

export const REPORT_ITEMS = [
  { path: "/app/reports", label: "Reports & Statutory Files", icon: FileText },
];

export const ORGANISATION_ITEMS = [
  { path: "/app/organisation/departments", label: "Departments", icon: Building2 },
  { path: "/app/organisation/designations", label: "Designations", icon: Briefcase },
  { path: "/app/organisation/locations", label: "Locations", icon: MapPin, match: ["/app/locations"] },
];

export const SETTINGS_GROUPS = [
  {
    label: "Attendance",
    items: [
      { path: "/app/settings/attendance", label: "Attendance Rules", exactPath: true },
      { path: "/app/settings/attendance/office-locations", label: "Office Locations" },
    ],
  },
  {
    label: "Leave",
    items: [
      { path: "/app/settings/leave/leave-types", label: "Leave Types" },
      { path: "/app/settings/leave/approval-workflow", label: "Request Approvals" },
    ],
  },
  {
    label: "Payroll",
    items: [
      { path: "/app/settings/payroll/pay-schedule", label: "Pay Schedule" },
      { path: "/app/settings/payroll/components", label: "Earnings & Deductions" },
      { path: "/app/settings/payroll/pay-groups", label: "Pay Groups" },
      { path: "/app/settings/payroll/statutory", label: "Statutory (TDS)" },
      { path: "/app/settings/payroll/round-rules", label: "Rounding Rules" },
      { path: "/app/settings/payroll/payslip-settings", label: "Payslip Settings" },
      { path: "/app/settings/payroll/approval-flow", label: "Approval Workflow" },
      { path: "/app/settings/payroll/company-bank", label: "Company Bank Settings" },
      { path: "/app/settings/payroll/go-live-data", label: "Go-live Data" },
    ],
  },
  {
    label: "Users & Access",
    items: [
      { path: "/app/settings/users/employee-logins", label: "Employee Logins" },
      { path: "/app/settings/users/activity", label: "Activity History" },
      { path: "/app/settings/users/exemptions", label: "Exempt Employees" },
      { path: "/app/settings/users/sign-in", label: "Sign-in Methods" },
      { path: "/app/settings/users/access-requests", label: "Access Requests" },
    ],
  },
  {
    label: "Recruitment",
    items: [{ path: "/app/settings/recruitment/team", label: "Team & Approvals" }],
  },
  {
    label: "Notifications",
    items: [{ path: "/app/settings/notifications/email", label: "Email" }],
  },
  {
    label: "Integrations",
    items: [{ path: "/app/settings/integrations", label: "Bank, Attendance & Email" }],
  },
];

// Sidebar: sections of items. `match` lists extra path prefixes that make
// an item active (its own path always does).
const RECRUITMENT_ITEMS = [
  { path: "/app/recruitment/dashboard", label: "Recruitment Overview", icon: LayoutDashboard },
  { path: "/app/recruitment/requests", label: "Hiring Requests", icon: ClipboardList },
  { path: "/app/recruitment/openings", label: "Vacancies", icon: Briefcase },
  { path: "/app/recruitment/candidates", label: "Candidates", icon: Users },
  { path: "/app/recruitment/applications", label: "Pipeline", icon: Columns3 },
  { path: "/app/recruitment/interviews", label: "Interviews", icon: CalendarFold },
  { path: "/app/recruitment/offers", label: "Offers", icon: FileSignature },
  { path: "/app/recruitment/prejoin", label: "Joining", icon: UserRoundPlus },
  { path: "/app/recruitment/integrations", label: "Channels", icon: RadioTower },
  { path: "/app/recruitment/careers", label: "Careers & settings", icon: Globe2 },
];

// Each entry makes one top-level destination. Filter the pages before
// deciding whether to display a link, a module or nothing.
export const NAV_SECTIONS = [
  { id: "home", title: "Dashboard", icon: LayoutDashboard, items: [
    { path: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, match: ["/app"], exact: ["/app"] },
  ] },
  { id: "people", title: "People", icon: Users, items: [
    { path: "/app/employee", label: "Employees", icon: Users },
    { path: "/app/appointment-letters", label: "Appointment Letters", icon: FileText },
    { path: "/app/data-check", label: "Data Check", icon: ClipboardCheck },
    { path: "/app/send-email", label: "Send Email", icon: Mail },
    ...BANK_CHANGE_ITEMS,
    ...ORGANISATION_ITEMS.map(item => ({ ...item, category: "Organisation" })),
  ] },
  { id: "time", title: "Time & leave", icon: CalendarDays, items: LEAVE_ATTENDANCE_ITEMS },
  { id: "recruitment", title: "Recruitment", icon: Briefcase, items: RECRUITMENT_ITEMS },
  { id: "payroll", title: "Payroll", icon: Wallet, items: PAYROLL_ITEMS },
  { id: "exits", title: "Offboarding", icon: DoorOpen, items: RESIGNATION_ITEMS },
  { id: "reports", title: "Reports", icon: FileSpreadsheet, items: REPORT_ITEMS },
  { id: "settings", title: "Settings", icon: Settings2, utility: true, items:
    SETTINGS_GROUPS.flatMap(group => group.items.map(item => ({
      ...item, category: group.label,
      icon: ({ Attendance: CalendarClock, Payroll: Wallet, Leave: CalendarDays, Recruitment: Briefcase,
        "Users & Access": ShieldCheck, Integrations: Network })[group.label] || FolderCheck,
    }))),
  },
  { id: "help", title: "Help center", icon: CircleHelp, utility: true, items: [
    { path: "/app/help", label: "Help Center", icon: CircleHelp },
  ] },
];

// exact: paths that match only when equal (so "/app" does not light up for every page).
export const isItemActive = (item, pathname) =>
  (item.exactPath ? pathname === item.path || pathname === item.path + "/" : isPathActive(pathname, item.path)) ||
  (item.match || []).some((prefix) =>
    (item.exact || []).includes(prefix) ? pathname === prefix || pathname === `${prefix}/` : isPathActive(pathname, prefix)
  );

// Flat list for the top-bar page search.
export const SEARCHABLE_PAGES = [
  { path: "/app/dashboard", label: "Dashboard", group: "", icon: LayoutDashboard },
  { path: "/app/help", label: "Help Center", group: "", icon: CircleHelp },
  { path: "/app/employee", label: "Employees", group: "People", icon: Users },
  { path: "/app/employee/add", label: "Add Employee", group: "People" },
  { path: "/app/appointment-letters", label: "Appointment Letters", group: "People" },
  { path: "/app/data-check", label: "Data Check", group: "People" },
  { path: "/app/send-email", label: "Send Email", group: "People" },
  ...LEAVE_ATTENDANCE_ITEMS.map((item) => ({ ...item, group: "Time & leave" })),
  ...LEAVE_TABS.map((item) => ({ ...item, group: "Time & leave" })),
  ...PAYROLL_ITEMS.map((item) => ({ ...item, group: "Payroll" })),
  ...RECRUITMENT_ITEMS.map((item) => ({ ...item, group: "Recruitment" })),
  ...RESIGNATION_ITEMS.map((item) => ({ ...item, group: "Offboarding" })),
  ...RESIGNATION_TABS.map((item) => ({ ...item, group: "Offboarding" })),
  ...BANK_CHANGE_ITEMS.map((item) => ({ ...item, group: "People" })),
  ...BANK_CHANGE_TABS.map((item) => ({ ...item, group: "People" })),
  ...REPORT_ITEMS.map((item) => ({ ...item, group: "Reports" })),
  ...ORGANISATION_ITEMS.map((item) => ({ ...item, group: "Organisation" })),
  ...SETTINGS_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: `Settings / ${g.label}` }))),
  { path: "/app/account/change-password", label: "Change Password", group: "My account" },
];

export const searchPages = (query, limit = 8, recruiter = true) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return SEARCHABLE_PAGES.filter((page) => {
    if (!recruiter && page.group === "Recruitment") return false;
    const text = `${page.label} ${page.group} ${page.group === "Offboarding" ? "resignation exit" : ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  }).slice(0, limit);
};

const EXTRA_TITLES = [
  { path: "/app/employee/edit", label: "Edit Employee", group: "People" },
  { path: "/app/locations/add", label: "Add Location", group: "Organisation" },
  { path: "/app/organisation", label: "Organisation", group: "" },
  { path: "/app/settings", label: "Settings", group: "" },
  { path: "/app/leave", label: "Leave", group: "Time & leave" },
  { path: "/app/attendance", label: "Attendance", group: "Time & leave" },
  { path: "/app/help", label: "Help Center", group: "" },
  { path: "/app/payroll/final-settlements/new", label: "New Final Settlement", group: "Payroll" },
  { path: "/app/resignation/request", label: "Resignation Request", group: "Offboarding" },
  { path: "/app/bank-change/all", label: "All Bank Change Requests", group: "People" },
  { path: "/app/bank-change/request", label: "Bank Change Request", group: "People" },
];

// { title, section } for the top bar, from the longest matching page path.
export const getPageMeta = (pathname) => {
  if (pathname === "/app" || pathname === "/app/") return { title: "Dashboard", section: "" };
  let best = null;
  [...SEARCHABLE_PAGES, ...EXTRA_TITLES].forEach((page) => {
    if (isPathActive(pathname, page.path) && (!best || page.path.length > best.path.length)) best = page;
  });
  if (!best) return { title: "Staunch HRMS", section: "" };
  return { title: best.label, section: (best.group || "").split(" / ")[0] };
};
