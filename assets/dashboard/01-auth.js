// ─── AUTH ──────────────────────────────────────────────────────
const INITIAL_AUTH_TIMEOUT_MS = 3000;

const useAuth = () => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async ({ timeoutMs = 10000 } = {}) => {
    const controller = typeof AbortController !== 'undefined' && timeoutMs ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const { ok, data } = await api('GET', '/api/auth/me', undefined, { signal: controller?.signal });
      if (ok) { setUser(data); return data; }
      return null;
    } catch {
      return null;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }, []);

  useEffect(() => { fetchMe({ timeoutMs: INITIAL_AUTH_TIMEOUT_MS }).finally(() => setLoading(false)); }, [fetchMe]);

  const signup = async (email, password, intent) => {
    const { ok, data } = await api('POST', '/api/auth/signup', { email, password, intent });
    if (ok && data.pendingVerification) {
      window.OmnifillAnalytics?.trackLead?.({
        content_name: 'Account signup',
        status: 'pending_verification',
      });
      return { pendingVerification: true, email: data.email };
    }
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Signup failed' };
  };

  const login = async (identifier, password) => {
    const { ok, data } = await api('POST', '/api/auth/login', { identifier, password });
    if (ok && data.mfaRequired) return { mfaRequired: true, mfaToken: data.mfaToken, email: data.email };
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Login failed', code: data.code, email: data.email };
  };

  const verifyEmail = async (email, code) => {
    const { ok, data } = await api('POST', '/api/auth/verify-email', { email, code });
    if (ok && data.mfaRequired) return { mfaRequired: true, mfaToken: data.mfaToken, email: data.email };
    if (ok) {
      window.OmnifillAnalytics?.trackRegistration?.({
        content_name: 'Email verification',
      });
      await fetchMe();
      return { success: true };
    }
    return { error: data.error || 'Verification failed' };
  };

  const resendVerification = async (email) => {
    const { ok, data } = await api('POST', '/api/auth/resend-verification', { email });
    if (ok) return { success: true };
    return { error: data.error || 'Could not resend code' };
  };

  const setPassword = async (password, currentPassword = '') => {
    const { ok, data } = await api('POST', '/api/auth/password', { password, currentPassword });
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Could not save password' };
  };

  const forgotPassword = async (email) => {
    const { ok, data } = await api('POST', '/api/auth/forgot-password', { email });
    if (ok) return { success: true };
    return { error: data.error || 'Could not send reset code' };
  };

  const resetPassword = async (email, code, password) => {
    const { ok, data } = await api('POST', '/api/auth/reset-password', { email, code, password });
    if (ok && data.mfaRequired) return { mfaRequired: true, mfaToken: data.mfaToken, email: data.email };
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Could not reset password' };
  };

  const verifyMfa = async ({ mfaToken, code, recoveryCode }) => {
    const { ok, data } = await api('POST', '/api/auth/2fa/verify', { mfaToken, code, recoveryCode });
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Could not verify 2FA code' };
  };

  const transferAuth = async token => {
    const { ok, data } = await api('POST', '/api/auth/transfer', { token });
    if (ok) { await fetchMe(); return { success: true }; }
    return { error: data.error || 'Google sign-in failed. Please try again.' };
  };

  const deleteAccount = async (confirmation = {}) => {
    const { ok, data } = await api('DELETE', '/api/auth/account', confirmation);
    if (ok) { setUser(null); return { success: true }; }
    return { error: data.error || 'Could not delete account' };
  };

  const logout = async () => {
    await api('POST', '/api/auth/logout');
    setUser(null);
  };

  return { user, loading, signup, login, verifyEmail, verifyMfa, transferAuth, resendVerification, setPassword, forgotPassword, resetPassword, deleteAccount, logout, refreshAuth: fetchMe };
};

// The screen itself is shared by all three portals: see 00a-auth-screen.js.
const AuthScreen = props => {
  const [switchAccount] = useState(() => consumePendingAccountSwitch());
  const [trialIntent] = useState(() => new URLSearchParams(window.location.search).get('onboarding') === 'trial');
  const SharedAuthScreen = window.OmnifillAuthScreen;
  return <SharedAuthScreen {...props} initialEmail={switchAccount?.email || ''} initialSignup={trialIntent && !switchAccount}/>;
};

// ─── SUBSCRIPTION WALL ─────────────────────────────────────────

