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
      icon: <><path d="M4.4 8.4H19.6L20.8 21.2H3.2ZM8.2 11.2A3.8 3.8 0 0 0 15.8 11.2H14A2 2 0 0 1 10 11.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M7.2 6.2A4.8 4.8 0 0 1 16.8 6.2H14.3A2.3 2.3 0 0 0 9.7 6.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></>,
    },
    partner: {
      title: 'Warehouse sign in',
      subtitle: 'See and update your clients’ orders.',
      signupSubtitle: 'For warehouses and 3PLs.',
      googleHref: signup => `/api/auth/google?portal=partner&intent=${signup ? 'signup' : 'signin'}`,
      canSignUp: true,
      photo: '/assets/stock/warehouse_2-1800.webp',
      photoPosition: '58% 50%',
      icon: <><path d="M2.8 10.4H21.2V21H18.2V13.8H5.8V21H2.8ZM8.4 16.4H15.6V21H8.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M12 3 21.6 8.2H2.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></>,
    },
    admin: {
      title: 'Admin sign in',
      subtitle: 'Omnifill staff only.',
      googleHref: () => '/api/auth/google?portal=admin',
      canSignUp: false,
      photo: '/assets/stock/truck_2-1800.webp',
      photoPosition: '60% 50%',
      icon: <><path d="M11 2.9 4 5.6V11.4C4 16.2 6.8 19.6 11 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13 2.9 20 5.6V11.4C20 16.2 17.2 19.6 13 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></>,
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

  // Someone a warehouse invited sees that warehouse's name and picture instead.
  const inviteCopy = ({ warehouse, email, signedInAs }) => ({
    signup: { title: `Join ${warehouse}`, subtitle: `Create your account and ${warehouse} can receive your orders. It never sees your prices or payment accounts.`, button: 'Create account' },
    signin: { title: `Connect to ${warehouse}`, subtitle: `Sign in and ${warehouse} can receive your orders. It never sees your prices or payment accounts.`, button: 'Sign in' },
    connect: { title: `Connect to ${warehouse}`, subtitle: <>You are signed in as <strong>{signedInAs}</strong>. The invitation was sent to {email}.</>, button: 'Connect this account' },
    decline: { title: 'Decline the invitation?', subtitle: `${warehouse} will not be connected to you.`, button: 'Decline' },
  });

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
    portal = 'dashboard', initialEmail = '', initialSignup = false, offer = '', invite = null, notice = '',
    onSignup, onLogin, onVerifyEmail, onVerifyMfa, onTransferAuth, onResendVerification, onForgotPassword, onResetPassword,
    onJoin, onConnect, onDecline, onSwitchAccount, workspaceFor, onCreateWorkspace,
  }) => {
    const config = PORTALS[portal] || PORTALS.dashboard;
    const look = invite ? PORTALS.partner : config;
    const firstStep = invite?.signedInAs ? 'connect' : invite && !invite.hasAccount ? 'signup' : 'signin';
    const [params] = useState(takeAuthParams);
    // signin | signup | verify | forgot | reset | mfa | transfer, for an invitation: connect | decline,
    // and for a signed-in warehouse that has no workspace yet: workspace
    const [step, setStep] = useState(() => {
      if (params.mfaToken) return 'mfa';
      if (params.transferToken) return 'transfer';
      if (invite) return firstStep;
      if (workspaceFor) return 'workspace';
      return initialSignup && config.canSignUp ? 'signup' : 'signin';
    });
    const [email, setEmail] = useState(invite?.email || initialEmail);
    const [password, setPassword] = useState('');
    const [warehouseName, setWarehouseName] = useState('');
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
      return run(async () => handleResult(await (signingUp ? (invite ? onJoin : onSignup) : onLogin)(email.trim(), password)));
    };

    const submitInvite = action => run(async () => handleResult(await action()));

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
      else if (step === 'connect') submitInvite(onConnect);
      else if (step === 'decline') submitInvite(onDecline);
      else if (step === 'workspace') {
        if (!warehouseName.trim()) setError('Enter the name of your warehouse.');
        else run(async () => handleResult(await onCreateWorkspace(warehouseName.trim())));
      }
      else submitCredentials();
    };

    const target = email ? <strong>{email}</strong> : 'your email';
    const copy = {
      signin: { title: config.title, subtitle: offer || config.subtitle, button: 'Sign in' },
      signup: { title: 'Create your account', subtitle: offer || config.signupSubtitle, button: 'Create account' },
      verify: { title: 'Check your email', subtitle: <>We sent a 6-digit code to {target}.</>, button: 'Continue' },
      forgot: { title: 'Reset your password', subtitle: 'We’ll email you a 6-digit code.', button: 'Send code' },
      reset: { title: 'Set a new password', subtitle: <>If {target} has an account, we sent it a 6-digit code.</>, button: 'Save password' },
      mfa: recoveryMode
        ? { title: 'Enter a recovery code', subtitle: 'One of the codes you saved when you turned on two-step sign-in.', button: 'Continue' }
        : { title: 'Enter your 6-digit code', subtitle: 'It’s in your authenticator app.', button: 'Continue' },
      transfer: { title: 'Signing you in…' },
      workspace: { title: 'Name your warehouse', subtitle: 'Your clients see it in invites and in their dashboard. You can change it later.', button: 'Create workspace' },
      ...(invite ? inviteCopy(invite) : {}),
    }[step];
    const credentials = step === 'signin' || step === 'signup';
    const passwordHint = 'At least 10 characters';
    const back = <button type="button" onClick={() => goTo(step === 'decline' ? firstStep : 'signin')}>Back</button>;
    const decline = <button type="button" onClick={() => goTo('decline')}>Decline</button>;

    return (
      <div className={`auth-screen is-${invite ? 'partner' : portal}`}>
        <div ref={headerRef}/>
        <div className="auth-photo" aria-hidden="true">
          <img src={look.photo} alt="" decoding="async" style={{ objectPosition: look.photoPosition }}/>
        </div>
        <main className="auth-main">
          <div className="auth-panel" key={step + recoveryMode}>
            <div className="auth-title">
              {invite?.logo ? <img className="auth-logo" src={invite.logo} alt=""/> : <svg className="auth-icon" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{look.icon}</svg>}
              <h1>{copy.title}</h1>
            </div>
            {copy.subtitle && <p className="auth-subtitle">{copy.subtitle}</p>}
            {notice && step === 'signin' && <p className="auth-message" role="status" style={{ marginTop:14 }}>{notice}</p>}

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
                  <Field label="Email" type="email" autoComplete="email" value={email} autoFocus={step === 'forgot'} readOnly={!!invite && signingUp}
                    onChange={event => setEmail(event.target.value)}/>
                )}
                {credentials && (
                  <Field label="Password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'}
                    placeholder={signingUp ? passwordHint : ''} value={password} onChange={event => setPassword(event.target.value)}/>
                )}

                {step === 'workspace' && (
                  <Field label="Warehouse name" type="text" autoComplete="organization" maxLength={120} value={warehouseName} autoFocus
                    onChange={event => setWarehouseName(event.target.value)}/>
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
                  {step === 'connect' && <><button type="button" onClick={onSwitchAccount}>Use another account</button>{decline}</>}
                  {step === 'decline' && back}
                  {step === 'workspace' && <><button type="button" onClick={() => window.location.assign('https://dashboard.omnifill.net')}>I sell products</button><button type="button" onClick={onSwitchAccount}>Sign out</button></>}
                  {step === 'signin' && (
                    <>
                      <button type="button" onClick={() => goTo('forgot')}>Forgot password?</button>
                      {invite?.hasAccount && decline}
                      {config.canSignUp && !invite?.hasAccount && <button type="button" onClick={() => goTo('signup')}>Create account</button>}
                    </>
                  )}
                  {step === 'signup' && <button type="button" onClick={() => goTo('signin')}>I already have an account</button>}
                  {step === 'signup' && invite && decline}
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

                {step === 'workspace' && (
                  <p className="auth-legal">Does your warehouse already use Omnifill? Ask its owner to add {workspaceFor} under Settings.</p>
                )}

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
