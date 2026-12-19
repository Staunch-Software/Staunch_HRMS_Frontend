// Console sign-in: password, then the 6-digit code from an authenticator
// app. The first sign-in adds the console to the app (setup key or link).
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Alert, Button, Card, FormField, TextInput } from "../../ui";
import { consoleApi, setConsoleSession } from "../consoleApi";
import styles from "../Console.module.css";

const groupKey = (secret) => (secret || "").replace(/(.{4})/g, "$1 ").trim();

const ConsoleLogin = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Sign in · Staunch HRMS Console";
  }, []);

  const signIn = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setStep(await consoleApi.login(username.trim(), password));
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const call = step.stage === "enroll" ? consoleApi.enroll : consoleApi.verify;
      const session = await call(step.challenge, code.replace(/\s/g, ""));
      setConsoleSession(session);
      navigate(session.user.must_change_password ? "/console/change-password" : "/console/customers", { replace: true });
    } catch (err) {
      setError(err.status === 401 && /Sign in again|Start the sign-in/.test(err.message)
        ? "The sign-in took too long. Start again."
        : err.message);
      if (err.status === 401 && /Sign in again|Start the sign-in/.test(err.message)) setStep(null);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <Card className={styles.authCard}>
        <h1 className={styles.authTitle}>Staunch HRMS provider console</h1>
        <p className={styles.muted}>For Staunch staff only. Customers sign in on their own company site.</p>
        {error && <Alert tone="danger" title="Not signed in">{error}</Alert>}

        {!step && (
          <form className={styles.stack} onSubmit={signIn}>
            <FormField label="Username">
              <TextInput data-autofocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            </FormField>
            <FormField label="Password">
              <TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </FormField>
            <Button type="submit" variant="primary" iconLeft={KeyRound} loading={busy} disabled={!username || !password}>
              Continue
            </Button>
          </form>
        )}

        {step && (
          <form className={styles.stack} onSubmit={confirm}>
            {step.stage === "enroll" ? (
              <>
                <Alert tone="info" title="Set up two-factor sign-in">
                  Open an authenticator app (Microsoft Authenticator, Google Authenticator or similar), choose
                  "Enter a setup key", and enter this key as a time-based account. On a phone you can tap the link instead.
                </Alert>
                <div className={styles.secret}>{groupKey(step.secret)}</div>
                <a href={step.otpauth_uri} className={styles.muted}>Open in an authenticator app on this device</a>
              </>
            ) : (
              <p className={styles.muted}>Enter the 6-digit code from your authenticator app.</p>
            )}
            <FormField label="6-digit code">
              <TextInput data-autofocus inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ""))} />
            </FormField>
            <div className={styles.row}>
              <Button type="submit" variant="primary" iconLeft={ShieldCheck} loading={busy} disabled={code.replace(/\s/g, "").length !== 6}>
                {step.stage === "enroll" ? "Finish setup and sign in" : "Sign in"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setStep(null); setCode(""); setError(""); }}>Back</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};

export default ConsoleLogin;
