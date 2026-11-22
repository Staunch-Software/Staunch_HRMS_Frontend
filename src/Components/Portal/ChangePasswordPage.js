import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut } from "lucide-react";
import cards from "./PortalCards.module.css";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import TextInput from "../../ui/TextInput";
import { changePassword, getStoredUser, homePathFor, logout } from "../../services/authService";

const MIN_LENGTH = 8;

// standalone: the forced first-login page at /change-password (no layout);
// otherwise rendered inside the portal / HR shell.
const ChangePasswordPage = ({ standalone = false }) => {
  const navigate = useNavigate();
  const forced = !!getStoredUser()?.must_change_password;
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
    if (newPassword.length < MIN_LENGTH) return setError(`New password must be at least ${MIN_LENGTH} characters.`);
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
      <FormField label="New password" required help={`At least ${MIN_LENGTH} characters`}>
        <TextInput type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </FormField>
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
