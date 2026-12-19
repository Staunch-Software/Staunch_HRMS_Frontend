import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Card, FormField, TextInput, useToast } from "../../ui";
import { consoleApi, setConsoleSession } from "../consoleApi";
import styles from "../Console.module.css";

const ConsoleChangePassword = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    if (next !== again) {
      setError("The two new passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setConsoleSession(await consoleApi.changePassword(current, next));
      toast.success("Password changed.");
      navigate("/console/customers", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <Card className={styles.authCard}>
        <h1 className={styles.authTitle}>Choose a new password</h1>
        <p className={styles.muted}>At least 12 characters, with letters and numbers. Other sessions are signed out.</p>
        {error && <Alert tone="danger" title="Not changed">{error}</Alert>}
        <form className={styles.stack} onSubmit={save}>
          <FormField label="Current password">
            <TextInput type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </FormField>
          <FormField label="New password">
            <TextInput type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </FormField>
          <FormField label="New password again">
            <TextInput type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          </FormField>
          <Button type="submit" variant="primary" loading={busy} disabled={!current || next.length < 12}>Change password</Button>
        </form>
      </Card>
    </div>
  );
};

export default ConsoleChangePassword;
