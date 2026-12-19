const portalDestinations = new Set([
  "/portal/profile",
  "/portal/payslips",
  "/portal/apply-permission",
  "/portal/requests",
  "/portal/apply-leave",
  "/portal/leave-balance",
  "/portal/apply-wfh",
  "/portal/attendance",
  "/portal/missed-punch",
]);

export const portalReturnPath = (value) => {
  if (typeof value !== "string") return "";
  const [path, query] = value.split("?");
  if (!portalDestinations.has(path)) return "";
  const month = new URLSearchParams(query).get("month");
  if (path === "/portal/payslips" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
    return path + "?month=" + month;
  }
  return path;
};

export const portalLoginPath = (value) => {
  const next = portalReturnPath(value);
  return next ? "/login?next=" + encodeURIComponent(next) : "/login";
};
