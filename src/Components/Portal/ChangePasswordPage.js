import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Circle, KeyRound, LogOut } from "lucide-react";
import cards from "./PortalCards.module.css";
import styles from "./ChangePasswordPage.module.css";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import TextInput from "../../ui/TextInput";
import { changePassword, getStoredUser, homePathFor, logout } from "../../services/authService";

const MIN_LENGTH = 8;
// Mirrors password_problem() in backend/app/core/security.py; the server has the full common list.
const COMMON = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd", "12345678", "123456789",
  "1234567890", "qwerty123", "qwerty12", "1q2w3e4r", "1qaz2wsx", "abc12345", "abcd1234", "admin123",
  "admin1234", "welcome1", "welcome123", "welcome@123", "letmein1", "iloveyou1", "india123", "india@123",
  "test1234", "test@123", "pass1234", "pass@123", "changeme1", "staunch123", "staunch@123", "hrms1234",
]);

const passwordChecks = (password, username) => {
  const name = (username || "").trim().toLowerCase();
  return [
    { label: `At least ${MIN_LENGTH} characters`, ok: password.length >= MIN_LENGTH },
    { label: "At least one letter and one number", ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
    { label: "Does not contain your username", ok: !!password && !(name && password.toLowerCase().includes(name)) },
    { label: "Not a common password", ok: !!password && !COMMON.has(password.toLowerCase()) },
  ];
};

const PasswordRules = ({ checks }) => (
  <ul className={styles.rules} aria-label="Password rules">
    {checks.map((c) => (
      <li key={c.label} className={c.ok ? styles.ruleOk : styles.rule}>
        {c.ok ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}
        <span>{c.label}</span>
        <span className="sr-only">{c.ok ? "(met)" : "(not met)"}</span>
      </li>
    ))}
  </ul>
);

// standalone: the forced first-login page at /change-password (no layout);
// otherwise rendered inside the portal / HR shell.
const ChangePasswordPage = ({ standalone = false }) => {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const forced = !!storedUser?.must_change_password;
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!currentPassword) return setError("Enter your current password.");
    const failed = passwordChecks(newPassword, storedUser?.username).find((c) => !c.ok);
    if (failed) return setError(`The new password does not meet the rules: ${failed.label.toLowerCase()}.`);
    if (newPassword !== confirmPassword) return setError("New password and confirmation do not match.");
    if (newPassword === currentPassword) return setError("New password must be different from the current password.");

    setSubmitting(true);
    try {
      const user = await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (standalone) {
        navigate(homePathFor(user), { replace: true });
        return;
      }
      setSuccess("Your password has been changed.");
    } catch (err) {
      setError(err.message || "Could not change your password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const form = (
    <form className={cards.passwordForm} onSubmit={handleSubmit} noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}
      <FormField label={forced ? "Temporary password" : "Current password"} required>
        <TextInput type="password" autoComplete="current-password" value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)} />
      </FormField>
      <FormField label="New password" required>
        <TextInput type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </FormField>
      <PasswordRules checks={passwordChecks(newPassword, storedUser?.username)} />
      <FormField label="Confirm new password" required>
        <TextInput type="password" autoComplete="new-password" value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)} />
      </FormField>
      <Button type="submit" variant="primary" iconLeft={KeyRound} loading={submitting} fullWidth={standalone}>
        {submitting ? "Saving..." : "Change password"}
      </Button>
      {standalone && (
        <Button variant="ghost" iconLeft={LogOut} onClick={handleLogout} fullWidth>
          Log out
        </Button>
      )}
    </form>
  );

  if (standalone) {
    return (
      <main className={cards.standalone}>
        <div className={cards.standaloneInner}>
          <Card>
            <h1 className={cards.standaloneTitle}>{forced ? "Set a new password" : "Change password"}</h1>
            <p className={cards.standaloneText}>
              {forced
                ? "You signed in with a temporary password from HR. Choose your own password to continue."
                : "Choose a new password for your account."}
            </p>
            {form}
          </Card>
        </div>
      </main>
    );
  }

  return (
    <Page>
      <PageHeader subtitle="Choose a new password for your account." />
      <Card title="Password">
        {form}
      </Card>
    </Page>
  );
};

export default ChangePasswordPage;
