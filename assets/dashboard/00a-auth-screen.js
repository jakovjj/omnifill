// ─── SHARED SIGN-IN SCREEN ─────────────────────────────────────
// One sign-in screen for the seller dashboard, the warehouse portal and the
// admin portal. Portal differences live in PORTALS; everything else is shared.
// Wrapped in a function because the portals declare their own top-level names.
(() => {
  const { useState, useEffect, useRef } = React;

  const PORTALS = {
    dashboard: {
      title: 'Sign in',
      subtitle: 'Your orders are waiting.',
      signupSubtitle: 'Free to start.',
      googleHref: () => '/api/auth/google',
      canSignUp: true,
      photo: '/assets/stock/easy_laptop.webp',
      photoPosition: '62% 50%',
      icon: <><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></>,
    },
    partner: {
      title: 'Warehouse sign in',
      subtitle: 'See and update your clients’ orders.',
      signupSubtitle: 'For warehouses and 3PLs.',
      googleHref: signup => `/api/auth/google?portal=partner&intent=${signup ? 'signup' : 'signin'}`,
      canSignUp: true,
      photo: '/assets/stock/warehouse_2-1800.webp',
      photoPosition: '58% 50%',
      icon: <><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect width="12" height="12" x="6" y="10"/></>,
    },
    admin: {
      title: 'Admin sign in',
      subtitle: 'Omnifill staff only.',
      googleHref: () => '/api/auth/google?portal=admin',
      canSignUp: false,
      photo: '/assets/stock/truck_2-1800.webp',
      photoPosition: '60% 50%',
      icon: <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></>,
    },
  };

  const GOOGLE_ERRORS = {
    google_not_configured: 'Google sign-in is not configured yet.',
    missing_google_params: 'Google sign-in did not return the expected details.',
    invalid_google_state: 'Google sign-in expired. Please try again.',
    google_profile_unavailable: 'Google did not return an email address.',
    google_email_unverified: 'Please verify your Google email address before signing in.',
    google_account_conflict: 'That email is already linked to a different Google account.',
    google_server_error: 'Google sign-in failed. Please try again.',
  };

  const LEGAL_URL = 'https://omnifill.net';

  // Google and email links come back with their state in the query string.
  const takeAuthParams = () => {
    const params = new URLSearchParams(window.location.search);
    const found = {
      error: params.get('auth_error'),
      mfaToken: params.get('mfa_token'),
      transferToken: params.get('auth_transfer'),
    };
    if (found.error || found.mfaToken || found.transferToken) {
      ['auth_error', 'mfa', 'mfa_token', 'auth_transfer'].forEach(key => params.delete(key));
      const query = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
    return found;
  };

  // One real input under six drawn slots, so paste and code autofill still work.
  const CodeInput = ({ label, value, onChange, onComplete, autoFocus, invalid }) => {
    const inputRef = useRef(null);
    const [focused, setFocused] = useState(false);
    const keepCaretAtEnd = () => {
      const input = inputRef.current;
      if (input && input.selectionStart !== input.value.length) input.setSelectionRange(input.value.length, input.value.length);
    };
    const handleChange = event => {
      const next = event.target.value.replace(/\D/g, '').slice(0, 6);
      onChange(next);
      if (next.length === 6 && next !== value) onComplete?.(next);
    };
    return (
      <div className={`auth-code${invalid ? ' is-invalid' : ''}`}>
        <input ref={inputRef} type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={label} aria-invalid={invalid || undefined}
          value={value} autoFocus={autoFocus} onChange={handleChange} onSelect={keepCaretAtEnd}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}/>
        <div className="auth-code-slots" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map(index => (
            <span key={index} className={focused && index === Math.min(value.length, 5) ? 'is-active' : ''}>{value[index] || ''}</span>
          ))}
        </div>
      </div>
    );
  };

  const Field = ({ label, ...input }) => (
    <label className="auth-field">
      <span>{label}</span>
      <input {...input}/>
    </label>
  );

  const AuthScreen = ({
    portal = 'dashboard', initialEmail = '', initialSignup = false,
    onSignup, onLogin, onVerifyEmail, onVerifyMfa, onTransferAuth, onResendVerification, onForgotPassword, onResetPassword,
  }) => {
    const config = PORTALS[portal] || PORTALS.dashboard;
    const [params] = useState(takeAuthParams);
    // signin | signup | verify | forgot | reset | mfa | transfer
    const [step, setStep] = useState(() => {
      if (params.mfaToken) return 'mfa';
      if (params.transferToken) return 'transfer';
      return initialSignup && config.canSignUp ? 'signup' : 'signin';
    });
    const [email, setEmail] = useState(initialEmail);
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [code, setCode] = useState('');
    const [recoveryMode, setRecoveryMode] = useState(false);
    const [recoveryCode, setRecoveryCode] = useState('');
    const [mfaToken, setMfaToken] = useState(params.mfaToken || '');
    const [error, setError] = useState(() => (params.error && !params.mfaToken && !params.transferToken
      ? GOOGLE_ERRORS[params.error] || GOOGLE_ERRORS.google_server_error
      : ''));
    const [resent, setResent] = useState(false);
    const [loading, setLoading] = useState(false);
    const busyRef = useRef(false);
    const headerRef = useRef(null);
    const signingUp = step === 'signup';

    const goTo = next => {
      setStep(next);
      setPassword('');
      setConfirm('');
      setCode('');
      setRecoveryMode(false);
      setRecoveryCode('');
      setError('');
      setResent(false);
    };

    const run = async action => {
      if (busyRef.current) return;
      busyRef.current = true;
      setLoading(true);
      setError('');
      setResent(false);
      try {
        await action();
      } catch {
        setError('Could not reach Omnifill. Please try again.');
      } finally {
        busyRef.current = false;
        setLoading(false);
      }
    };

    const handleResult = result => {
      if (result?.mfaRequired) {
        goTo('mfa');
        setMfaToken(result.mfaToken || '');
        if (result.email) setEmail(result.email);
      } else if (result?.pendingVerification || result?.code === 'email_unverified') {
        goTo('verify');
        if (result.email) setEmail(result.email);
      } else if (result?.error) {
        setError(result.error);
        setCode('');
      }
    };

    useEffect(() => {
      if (!params.transferToken) return;
      run(async () => {
        const result = await onTransferAuth(params.transferToken);
        if (result?.error) {
          goTo('signin');
          setError(result.error);
        }
      });
    }, []);

    // The homepage's own header, with only the logo: nothing to click away to mid sign-in.
    useEffect(() => window.OmnifillPublicSite?.mountHeader({ container: headerRef.current }), []);

    const submitCredentials = () => {
      if (!email.trim()) return setError('Enter your email.');
      if (signingUp && password.length < 10) return setError('Use at least 10 characters for your password.');
      if (!password) return setError('Enter your password.');
      return run(async () => handleResult(await (signingUp ? onSignup : onLogin)(email.trim(), password)));
    };

    const submitVerify = (value = code) => {
      if (value.length !== 6) return setError('Enter all 6 digits.');
      return run(async () => handleResult(await onVerifyEmail(email, value)));
    };

    const submitMfa = (value = code) => {
      if (recoveryMode && !recoveryCode.trim()) return setError('Enter a recovery code.');
      if (!recoveryMode && value.length !== 6) return setError('Enter all 6 digits.');
      return run(async () => handleResult(await onVerifyMfa({
        mfaToken,
        code: recoveryMode ? '' : value,
        recoveryCode: recoveryMode ? recoveryCode : '',
      })));
    };

    const submitForgot = () => {
      if (!email.trim()) return setError('Enter your email.');
      return run(async () => {
        const result = await onForgotPassword(email.trim());
        if (result?.error) setError(result.error);
        else if (step === 'reset') setResent(true);
        else goTo('reset');
      });
    };

    const submitReset = () => {
      if (code.length !== 6) return setError('Enter all 6 digits.');
      if (password.length < 10) return setError('Use at least 10 characters for your password.');
      if (password !== confirm) return setError('Passwords do not match.');
      return run(async () => handleResult(await onResetPassword(email.trim(), code, password)));
    };

    const resendVerification = () => run(async () => {
      const result = await onResendVerification(email);
      if (result?.error) setError(result.error);
      else setResent(true);
    });

    const submit = event => {
      event.preventDefault();
      if (step === 'verify') submitVerify();
      else if (step === 'mfa') submitMfa();
      else if (step === 'forgot') submitForgot();
      else if (step === 'reset') submitReset();
      else submitCredentials();
    };

    const target = email ? <strong>{email}</strong> : 'your email';
    const copy = {
      signin: { title: config.title, subtitle: config.subtitle, button: 'Sign in' },
      signup: { title: 'Create your account', subtitle: config.signupSubtitle, button: 'Create account' },
      verify: { title: 'Check your email', subtitle: <>We sent a 6-digit code to {target}.</>, button: 'Continue' },
      forgot: { title: 'Reset your password', subtitle: 'We’ll email you a 6-digit code.', button: 'Send code' },
      reset: { title: 'Set a new password', subtitle: <>If {target} has an account, we sent it a 6-digit code.</>, button: 'Save password' },
      mfa: recoveryMode
        ? { title: 'Enter a recovery code', subtitle: 'One of the codes you saved when you turned on two-step sign-in.', button: 'Continue' }
        : { title: 'Enter your 6-digit code', subtitle: 'It’s in your authenticator app.', button: 'Continue' },
      transfer: { title: 'Signing you in…' },
    }[step];
    const credentials = step === 'signin' || step === 'signup';
    const passwordHint = 'At least 10 characters';
    const back = <button type="button" onClick={() => goTo('signin')}>Back</button>;

    return (
      <div className={`auth-screen is-${portal}`}>
        <div ref={headerRef}/>
        <div className="auth-photo" aria-hidden="true">
          <img src={config.photo} alt="" decoding="async" style={{ objectPosition: config.photoPosition }}/>
        </div>
        <main className="auth-main">
          <div className="auth-panel" key={step + recoveryMode}>
            <div className="auth-title">
              <svg className="auth-icon" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{config.icon}</svg>
              <h1>{copy.title}</h1>
            </div>
            {copy.subtitle && <p className="auth-subtitle">{copy.subtitle}</p>}

            {step === 'transfer' ? null : (
              <form onSubmit={submit} noValidate>
                {credentials && (
                  <>
                    <a className="auth-google" href={config.googleHref(signingUp)}>
                      <img src="/assets/google-g-logo.webp" alt="" width="18" height="18"/>
                      Continue with Google
                    </a>
                    <div className="auth-or">or</div>
                  </>
                )}

                {(credentials || step === 'forgot') && (
                  <Field label="Email" type="email" autoComplete="email" value={email} autoFocus={step === 'forgot'}
                    onChange={event => setEmail(event.target.value)}/>
                )}
                {credentials && (
                  <Field label="Password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'}
                    placeholder={signingUp ? passwordHint : ''} value={password} onChange={event => setPassword(event.target.value)}/>
                )}

                {step === 'verify' && <CodeInput label="Verification code" value={code} onChange={setCode} onComplete={submitVerify} invalid={!!error} autoFocus/>}
                {step === 'mfa' && !recoveryMode && <CodeInput label="Authenticator code" value={code} onChange={setCode} onComplete={submitMfa} invalid={!!error} autoFocus/>}
                {step === 'mfa' && recoveryMode && (
                  <Field label="Recovery code" type="text" autoComplete="off" placeholder="ABCD-EFGH" value={recoveryCode} autoFocus
                    onChange={event => setRecoveryCode(event.target.value.toUpperCase())}/>
                )}

                {step === 'reset' && (
                  <>
                    <CodeInput label="Reset code" value={code} onChange={setCode} autoFocus/>
                    <Field label="New password" type="password" autoComplete="new-password" placeholder={passwordHint} value={password}
                      onChange={event => setPassword(event.target.value)}/>
                    <Field label="Repeat password" type="password" autoComplete="new-password" value={confirm}
                      onChange={event => setConfirm(event.target.value)}/>
                  </>
                )}

                {error && <p className="auth-message is-error" role="alert">{error}</p>}
                {resent && <p className="auth-message" role="status">New code sent.</p>}

                <button type="submit" className="auth-submit" disabled={loading}>{loading ? 'One moment…' : copy.button}</button>

                <div className="auth-links">
                  {step === 'signin' && (
                    <>
                      <button type="button" onClick={() => goTo('forgot')}>Forgot password?</button>
                      {config.canSignUp && <button type="button" onClick={() => goTo('signup')}>Create account</button>}
                    </>
                  )}
                  {step === 'signup' && <button type="button" onClick={() => goTo('signin')}>I already have an account</button>}
                  {step === 'forgot' && back}
                  {step === 'verify' && <>{back}<button type="button" onClick={resendVerification}>Resend code</button></>}
                  {step === 'reset' && <>{back}<button type="button" onClick={submitForgot}>Resend code</button></>}
                  {step === 'mfa' && (
                    <>
                      {back}
                      <button type="button" onClick={() => { setRecoveryMode(value => !value); setCode(''); setRecoveryCode(''); setError(''); }}>
                        {recoveryMode ? 'Use authenticator app' : 'Use a recovery code'}
                      </button>
                    </>
                  )}
                </div>

                {signingUp && (
                  <p className="auth-legal">
                    By signing up you agree to the <a href={`${LEGAL_URL}/terms-of-service`} target="_blank" rel="noreferrer">Terms</a>, <a href={`${LEGAL_URL}/privacy-policy`} target="_blank" rel="noreferrer">Privacy Policy</a> and <a href={`${LEGAL_URL}/data-processing-agreement`} target="_blank" rel="noreferrer">DPA</a>.
                  </p>
                )}
              </form>
            )}
          </div>
        </main>
      </div>
    );
  };

  window.OmnifillAuthScreen = AuthScreen;
})();
