// Landing page for a Staunch support session opened from the provider
// console. The token arrives in the URL fragment (never sent to a server);
// it is stored like a normal sign-in and removed from the address bar.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button } from "../../ui";
import { setAuthToken } from "../../services/apiClient";
import { fetchCurrentUser, homePathFor, logout } from "../../services/authService";
import styles from "./Support.module.css";

const SupportLoginPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setError("This support link has no sign-in token. Open it again from the provider console.");
      return;
    }
    logout();
    setAuthToken(token);
    fetchCurrentUser()
      .then((user) => navigate(homePathFor(user), { replace: true }))
      .catch(() => {
        logout();
        setError("This support access has expired or was ended. Ask for new access in the provider console.");
      });
  }, [navigate]);

  return (
    <div className={styles.page}>
      {error ? (
        <Alert tone="danger" title="Support sign-in failed" action={<Button size="sm" onClick={() => navigate("/login")}>Go to sign-in</Button>}>
          {error}
        </Alert>
      ) : (
        <p className={styles.waiting}>Opening the support session...</p>
      )}
    </div>
  );
};

export default SupportLoginPage;
