
import React, { useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import {
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';

import styles from './Admin_Login.module.css';
import StaunchLogo from '../../Images/StaunchLogo.png';
import Alert from '../../ui/Alert';
import Button from '../../ui/Button';
import Checkbox from '../../ui/Checkbox';
import FormField from '../../ui/FormField';
import TextInput from '../../ui/TextInput';

import { homePathFor, loginAndLoadUser } from '../../services/authService';
import {
  API_BASE_URL,
  DEFAULT_API_BASE_URL,
  normalizeServerUrl,
  setApiBaseUrl,
} from '../../services/apiClient';
import { isNativeApp } from '../../services/mobileAttendance/native';
import { loginRequest } from '../../services/msalConfig';
import { loginWithMicrosoft } from '../../services/microsoftAuthService';

const FEATURES = [
  { icon: CalendarCheck, text: 'Attendance, leave and permissions in one place' },
  { icon: Wallet, text: 'Payroll for every pay group, ready for the bank' },
  { icon: ShieldCheck, text: 'Separate, secure access for HR and employees' },
];

function Admin_Login() {
  const { instance, inProgress } = useMsal();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorUser, setErrorUser] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [lockMessage, setLockMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [microsoftSubmitting, setMicrosoftSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setErrorUser('');
    setErrorPassword('');
    setLockMessage('');

    let isValid = true;

    if (!username.trim()) {
      setErrorUser('Enter your username to continue');
      isValid = false;
    }

    if (!password) {
      setErrorPassword('Enter your password to continue');
      isValid = false;
    }

    if (!isValid) return;

    setSubmitting(true);

    try {
      const user = await loginAndLoadUser(username.trim(), password);
      window.location.href = homePathFor(user);
    } catch (err) {
      if (err.status === 423) setLockMessage(err.message);
      else setErrorPassword(err.message || 'Invalid username or password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMicrosoftLogin = async () => {
    setErrorPassword('');
    setLockMessage('');
    setMicrosoftSubmitting(true);

    try {
      const response = await instance.loginPopup(loginRequest);

      if (!response.account || !response.accessToken) {
        throw new Error('Microsoft did not return the required account information.');
      }

      instance.setActiveAccount(response.account);

      const user = await loginWithMicrosoft(response.accessToken);

      window.location.href = homePathFor(user);
    } catch (err) {
      console.error('Microsoft sign-in failed:', err);

      if (err.errorCode === 'user_cancelled') {
        setErrorPassword('Microsoft sign-in was cancelled.');
      } else if (err.errorCode === 'interaction_in_progress') {
        setErrorPassword('Another Microsoft sign-in is already in progress.');
      } else {
        setErrorPassword(
          err.message || 'Microsoft sign-in failed. Please try again.'
        );
      }
    } finally {
      setMicrosoftSubmitting(false);
    }
  };

  const changeServer = () => {
    const current = API_BASE_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '');
    const answer = window.prompt(
      'Server address (for example 192.168.14.100:8020). Leave empty for the default.',
      current
    );

    if (answer === null) return;

    const next = normalizeServerUrl(answer);
    setApiBaseUrl(next === DEFAULT_API_BASE_URL ? '' : next);
    window.location.reload();
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const microsoftBusy =
    microsoftSubmitting || inProgress !== InteractionStatus.None;

  return (
    <div className={styles.container}>
      <aside className={styles.brandPanel} aria-hidden="true">
        <div className={styles.brandTop}>
          <img src={StaunchLogo} alt="" className={styles.logoTile} />
          <span className={styles.brandName}>Staunch HRMS</span>
        </div>

        <div className={styles.brandBody}>
          <h2 className={styles.headline}>
            Your people, time and pay, together.
          </h2>
          <p className={styles.tagline}>
            Run attendance, leave and payroll for every location from one calm,
            simple workspace.
          </p>
          <ul className={styles.features}>
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className={styles.feature}>
                <span className={styles.featureIcon}><Icon /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.brandFoot}>
          © {new Date().getFullYear()} Staunch. All rights reserved.
        </div>
      </aside>

      <main className={styles.formPanel}>
        <div className={styles.signInForm}>
          <div className={styles.mobileBrand}>
            <img src={StaunchLogo} alt="Staunch logo" className={styles.mobileLogo} />
            <span className={styles.brandName}>Staunch HRMS</span>
          </div>

          <h1 className={styles.title}>Sign in</h1>
          <p className={styles.accessText}>
            Welcome back. Enter your details to continue.
          </p>

          <form onSubmit={handleLogin} noValidate className={styles.form}>
            {lockMessage && (
              <Alert tone="warning" title="Sign-in locked">
                {lockMessage}
              </Alert>
            )}

            <FormField label="Username or Employee ID" error={errorUser}>
              <TextInput
                id="login-username"
                iconLeft={User}
                placeholder="e.g. hr.admin or EMP001"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errorUser) setErrorUser('');
                }}
              />
            </FormField>

            <FormField
              label="Password"
              error={errorPassword}
              htmlFor="login-password"
            >
              <div className={styles.passwordWrap}>
                <TextInput
                  id="login-password"
                  iconLeft={Lock}
                  className={styles.passwordInput}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  invalid={!!errorPassword}
                  aria-describedby={errorPassword ? 'login-password-error' : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorPassword) setErrorPassword('');
                  }}
                />

                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </FormField>

            <div className={styles.optionsRow}>
              <Checkbox label="Keep me signed in" />
              <a href="/forgot-password" className={styles.forgotPassword}>
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={submitting}
              className={styles.signInButton}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <div className={styles.microsoftDivider}>
            <span>OR</span>
          </div>

          <button
            type="button"
            className={styles.microsoftButton}
            onClick={handleMicrosoftLogin}
            disabled={submitting || microsoftBusy}
          >
            {microsoftBusy ? 'Connecting to Microsoft…' : 'Sign in with Microsoft'}
          </button>

          <p className={styles.formFoot}>
            Trouble signing in? Contact your HR administrator.
          </p>

          {isNativeApp() && (
            <p className={styles.formFoot}>
              Server: {API_BASE_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '')}{' '}
              <button
                type="button"
                className={styles.serverButton}
                onClick={changeServer}
              >
                Change
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default Admin_Login;
