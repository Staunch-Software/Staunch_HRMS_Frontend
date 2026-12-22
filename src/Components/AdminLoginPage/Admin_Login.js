import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, Eye, EyeOff, Lock, Mail, ShieldCheck, User, Wallet } from 'lucide-react';
import styles from './Admin_Login.module.css';
import StaunchLogo from '../../Images/StaunchLogo.png';
import Alert from '../../ui/Alert';
import Button from '../../ui/Button';
import Checkbox from '../../ui/Checkbox';
import FormField from '../../ui/FormField';
import TextInput from '../../ui/TextInput';
import { canUsePortal, homePathFor, loginAndLoadUser } from '../../services/authService';
import { API_BASE_URL, DEFAULT_API_BASE_URL, normalizeServerUrl, setApiBaseUrl } from '../../services/apiClient';
import { portalReturnPath } from '../../services/portalReturnPath';
import { isNativeApp } from '../../services/mobileAttendance/native';
import { changeCompany, companyCodesEnabled, getCompany, needsCompany } from '../../services/companyService';
import { fetchSignInOptions, isCancelled, microsoftAccessToken } from '../../services/microsoftSignIn';
import { loginWithMicrosoft, loginWithMicrosoftGuest, requestGuestInvitation } from '../../services/microsoftAuthService';
import { maskEmail, requestEmailOtp, verifyEmailOtp } from '../../services/emailOtpAuthService';
import OtpInput from './OtpInput';

// After any sign-in: a full page load so every context fetches with the new token.
const goHome = (user) => {
  const next = portalReturnPath(new URLSearchParams(window.location.search).get('next'));
  window.location.href = canUsePortal(user) && !user.must_change_password && next ? next : homePathFor(user);
};

// Sign in with a one-time code sent to the employee's registered personal email.
function EmailCodeSignIn({ onBack }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (waitUntil <= now) return undefined;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [waitUntil, now]);

  const send = async (e) => {
    e?.preventDefault();
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Enter your personal email address');
      return;
    }
    setBusy(true);
    try {
      const result = await requestEmailOtp(email.trim());
      setSent(true);
      setOtp('');
      setNotice(null);
      setWaitUntil(Date.now() + (result?.resend_after_seconds || 0) * 1000);
      setNow(Date.now());
    } catch (err) {
      setError(err.message || 'Could not send the code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code = otp) => {
    if (code.length !== 6 || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await verifyEmailOtp(email.trim(), code);
      if (result.user) {
        goHome(result.user);
        return;
      }
      setNotice({ tone: result.status === 'pending' ? 'info' : 'warning', text: result.message });
    } catch (err) {
      setError(err.message || 'That code is not correct or has expired.');
      setOtp('');
    } finally {
      setBusy(false);
    }
  };

  const wait = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  return (
    <div className={styles.form}>
      <button type="button" className={styles.backLink} onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> Other ways to sign in
      </button>
      {!sent ? (
        <form onSubmit={send} noValidate className={styles.form}>
          <p className={styles.accessText}>We will email a six-digit code to the personal email HR has on record.</p>
          <FormField label="Personal email" error={error}>
            <TextInput id="login-otp-email" iconLeft={Mail} type="email" autoComplete="email" autoFocus
              value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }} />
          </FormField>
          <Button type="submit" variant="primary" fullWidth loading={busy}>Send code</Button>
        </form>
      ) : notice ? (
        <>
          <Alert tone={notice.tone}>{notice.text}</Alert>
          <Button fullWidth onClick={onBack}>Back to sign in</Button>
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); verify(); }} noValidate className={styles.form}>
          <p className={styles.accessText}>
            If {maskEmail(email.trim())} is registered, a code is on its way. It expires in a few minutes.
          </p>
          <OtpInput value={otp} onChange={(v) => { setOtp(v); if (error) setError(''); }} onComplete={verify}
            disabled={busy} invalid={!!error} />
          {error && <p className={styles.otpError} role="alert">{error}</p>}
          <Button type="submit" variant="primary" fullWidth loading={busy} disabled={otp.length !== 6}>Verify and sign in</Button>
          <p className={styles.formFoot}>
            {wait > 0 ? `You can ask for a new code in ${wait}s.` : (
              <button type="button" className={styles.serverButton} onClick={send} disabled={busy}>Send a new code</button>
            )}
          </p>
        </form>
      )}
    </div>
  );
}

// An employee without a work account is invited as a Microsoft guest on their
// personal email, accepts the invitation, then signs in with Microsoft.
function GuestSignIn({ microsoft, onBack }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const invite = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Enter your personal email address');
      return;
    }
    setBusy('invite');
    try {
      setMessage(await requestGuestInvitation(email.trim()));
    } catch (err) {
      setError(err.message || 'Could not send the invitation. Try again.');
    } finally {
      setBusy('');
    }
  };

  const signIn = async () => {
    setError('');
    setBusy('signin');
    try {
      const token = await microsoftAccessToken(microsoft, { loginHint: email.trim() || undefined });
      goHome(await loginWithMicrosoftGuest(token));
    } catch (err) {
      if (!isCancelled(err)) setError(err.message || 'Microsoft sign-in failed.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className={styles.form}>
      <button type="button" className={styles.backLink} onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> Other ways to sign in
      </button>
      <p className={styles.accessText}>
        No work email? Get a Microsoft invitation on the personal email HR has on record, accept it, then sign in.
      </p>
      <form onSubmit={invite} noValidate className={styles.form}>
        <FormField label="Personal email" error={error}>
          <TextInput id="login-guest-email" iconLeft={Mail} type="email" autoComplete="email" autoFocus
            value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }} />
        </FormField>
        {message && <Alert tone="info">{message}</Alert>}
        <Button type="submit" fullWidth loading={busy === 'invite'} disabled={!!busy}>Send me an invitation</Button>
      </form>
      <Button variant="primary" fullWidth loading={busy === 'signin'} disabled={!!busy} onClick={signIn}>
        I accepted it: sign in with Microsoft
      </Button>
    </div>
  );
}

const FEATURES = [
  { icon: CalendarCheck, text: 'Attendance, leave and permissions in one place' },
  { icon: Wallet, text: 'Payroll for every pay group, ready for the bank' },
  { icon: ShieldCheck, text: 'Separate, secure access for HR and employees' },
];

function Admin_Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorUser, setErrorUser] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [lockMessage, setLockMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [options, setOptions] = useState(null);
  const [mode, setMode] = useState('password');
  const [microsoftBusy, setMicrosoftBusy] = useState(false);
  const [microsoftError, setMicrosoftError] = useState('');
  const company = getCompany();
  const blocked = needsCompany();

  useEffect(() => {
    if (blocked) return undefined;
    let active = true;
    fetchSignInOptions().then((value) => { if (active) setOptions(value); }).catch(() => {});
    return () => { active = false; };
  }, [blocked]);

  // The Microsoft window needs a browser; the phone app offers the other methods.
  const microsoft = !isNativeApp() ? options?.microsoft : null;
  const guestAccounts = !!(microsoft && options?.guest_accounts);
  const emailCode = !!options?.email_code;

  if (blocked) return <Navigate to="/company" replace />;

  const signInWithMicrosoft = async () => {
    setMicrosoftError('');
    setMicrosoftBusy(true);
    try {
      goHome(await loginWithMicrosoft(await microsoftAccessToken(microsoft)));
    } catch (err) {
      if (!isCancelled(err)) setMicrosoftError(err.message || 'Microsoft sign-in failed.');
    } finally {
      setMicrosoftBusy(false);
    }
  };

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
      // Hard navigation (not react-router's navigate()) so EmployeeContext/
      // DepartmentContext/etc. remount fresh with the token already in
      // localStorage: they fetch once on mount and don't retry.
      // HR -> /app, employees -> /portal, pending password change first.
      goHome(await loginAndLoadUser(username.trim(), password));
    } catch (err) {
      if (err.status === 423) setLockMessage(err.message);
      else setErrorPassword(err.message || 'Invalid username or password');
    } finally {
      setSubmitting(false);
    }
  };

  const changeServer = () => {
    const current = API_BASE_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '');
    const answer = window.prompt('Server address (for example 192.168.14.100:8020). Leave empty for the default.', current);
    if (answer === null) return;
    const next = normalizeServerUrl(answer);
    setApiBaseUrl(next === DEFAULT_API_BASE_URL ? '' : next);
    window.location.reload();
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className={styles.container}>
      <aside className={styles.brandPanel} aria-hidden="true">
        <div className={styles.brandTop}>
          <img src={StaunchLogo} alt="" className={styles.logoTile} />
          <span className={styles.brandName}>Staunch HRMS</span>
        </div>
        <div className={styles.brandBody}>
          <h2 className={styles.headline}>Your people, time and pay, together.</h2>
          <p className={styles.tagline}>
            Run attendance, leave and payroll for every location from one calm, simple workspace.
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
        <div className={styles.brandFoot}>© {new Date().getFullYear()} Staunch. All rights reserved.</div>
      </aside>

      <main className={styles.formPanel}>
        <div className={styles.signInForm}>
          <div className={styles.mobileBrand}>
            {company ? (
              <>
                <img src={company.logo_url && !logoFailed ? company.logo_url : StaunchLogo} alt=""
                  className={styles.mobileLogo} onError={() => setLogoFailed(true)} />
                <span className={styles.brandName}>{company.name}</span>
              </>
            ) : (
              <>
                <img src={StaunchLogo} alt="Staunch logo" className={styles.mobileLogo} />
                <span className={styles.brandName}>Staunch HRMS</span>
              </>
            )}
          </div>
          <h1 className={styles.title}>Sign in</h1>
          {mode === 'code' && <EmailCodeSignIn onBack={() => setMode('password')} />}
          {mode === 'guest' && <GuestSignIn microsoft={microsoft} onBack={() => setMode('password')} />}
          {mode === 'password' && (<>
          <p className={styles.accessText}>Welcome back. Enter your details to continue.</p>

          <form onSubmit={handleLogin} noValidate className={styles.form}>
            {lockMessage && <Alert tone="warning" title="Sign-in locked">{lockMessage}</Alert>}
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

            <FormField label="Password" error={errorPassword} htmlFor="login-password">
              <div className={styles.passwordWrap}>
                <TextInput
                  id="login-password"
                  iconLeft={Lock}
                  className={styles.passwordInput}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  invalid={!!errorPassword}
                  aria-describedby={errorPassword ? "login-password-error" : undefined}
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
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

            <Button type="submit" variant="primary" fullWidth loading={submitting} className={styles.signInButton}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          {(microsoft || emailCode) && (
            <div className={styles.altMethods}>
              <div className={styles.divider}><span>or</span></div>
              {microsoftError && <Alert tone="danger">{microsoftError}</Alert>}
              {microsoft && (
                <Button fullWidth loading={microsoftBusy} onClick={signInWithMicrosoft}>
                  Sign in with Microsoft
                </Button>
              )}
              {emailCode && (
                <Button fullWidth iconLeft={Mail} onClick={() => setMode('code')}>Sign in with an email code</Button>
              )}
              {guestAccounts && (
                <button type="button" className={styles.serverButton} onClick={() => setMode('guest')}>
                  No work email? Use your personal email with Microsoft
                </button>
              )}
            </div>
          )}
          </>)}
          <p className={styles.formFoot}>Trouble signing in? Contact your HR administrator.</p>
          {companyCodesEnabled() && company && (
            <p className={styles.formFoot}>
              Company: {company.name} ({company.code}){' '}
              <button type="button" className={styles.serverButton} onClick={changeCompany}>
                Change
              </button>
            </p>
          )}
          {isNativeApp() && !companyCodesEnabled() && (
            <p className={styles.formFoot}>
              Server: {API_BASE_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '')}{' '}
              <button type="button" className={styles.serverButton} onClick={changeServer}>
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
