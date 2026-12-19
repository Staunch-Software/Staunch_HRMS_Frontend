import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { portalLoginPath } from "../../services/portalReturnPath";
import { getAuthToken } from "../../services/apiClient";
import {
  canUsePortal,
  fetchCurrentUser,
  getStoredUser,
  homePathFor,
  isHr,
} from "../../services/authService";

// Route guard. With no stored token, bounce straight to /login instead of
// letting the page render and then fail on its first API call with a 401.
// area: "hr" (/app/*, HR only), "portal" (/portal/*, logins linked to an
// employee) or "any" (e.g. the forced change-password page). A pending
// password change is enforced before any other area.
const RequireAuth = ({ children, area = "hr" }) => {
  const { pathname, search } = useLocation();
  const token = getAuthToken();
  // Read on every render: React reuses this instance across sibling routes,
  // so a copy kept in state would go stale (e.g. after a password change).
  const storedUser = token ? getStoredUser() : null;
  const [fetchedUser, setFetchedUser] = useState(null);
  const [error, setError] = useState("");
  const user = storedUser || fetchedUser;

  useEffect(() => {
    if (!token || user) return undefined;
    let cancelled = false;
    fetchCurrentUser()
      .then((me) => {
        if (!cancelled) setFetchedUser(me);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load your account.");
      });
    return () => {
      cancelled = true;
    };
  }, [token, user]);

  if (!token) {
    return <Navigate to={portalLoginPath(pathname + search)} replace />;
  }
  if (!user) {
    return <div style={{ padding: 24, color: error ? "#dc3545" : "#495057" }}>{error || "Loading..."}</div>;
  }
  if (user.must_change_password && area !== "any") {
    return <Navigate to="/change-password" replace />;
  }
  if (area === "hr" && !isHr(user)) {
    return <Navigate to={homePathFor(user)} replace />;
  }
  if (area === "portal" && !canUsePortal(user)) {
    return <Navigate to={isHr(user) ? "/app/dashboard" : "/login"} replace />;
  }
  return children;
};

export default RequireAuth;
