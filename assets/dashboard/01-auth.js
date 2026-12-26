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
      if (ok) { setShipBobVisible(data.shipbobVisible); setUser(data); return data; }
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

// "Choose Business" on the pricing page opens /settings?tab=plan&buy=business, Scale the same with buy=scale. After signing in, 11-app.js
// goes straight to the payment page. Google sends people back to Home, so the choice is kept in this browser tab.
const PLAN_ASKED_KEY = 'omnifill_plan_after_signin';
const PLANS_TO_BUY = { business:'Omnifill Business, $29 a month', scale:'Omnifill Scale, $399 a month' };
const planAskedInAddress = () => {
  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname !== '/settings' || params.get('tab') !== 'plan') return null;
  const buy = params.get('buy');
  // Older links say monthly or yearly and mean Business.
  return { buy:!buy ? '' : PLANS_TO_BUY[buy] ? buy : 'business' };
};

// A warehouse invites by email with dashboard.omnifill.net/#invite=... The token leaves the address at once and
// waits in this browser tab, also while someone is away signing in with Google.
const WAREHOUSE_INVITE_KEY = 'omnifill_warehouse_invite';
try {
  const token = /^#invite=([\w-]+)$/.exec(window.location.hash)?.[1];
  if (token) {
    sessionStorage.setItem(WAREHOUSE_INVITE_KEY, token);
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
  }
} catch {}

const WAREHOUSE_INVITE_CLOSED = {
  gone: () => 'This invitation is no longer available.',
  declined: warehouse => `The invitation from ${warehouse} was declined.`,
  expired: warehouse => `This invitation has expired. Ask ${warehouse} for a new one.`,
  connected: warehouse => `You are already connected to ${warehouse}.`,
};

// Connects whoever signs in with the invited address by itself. Any other account is asked first.
const useWarehouseInvite = (user, refreshAuth) => {
  const [token, setToken] = useState(() => { try { return sessionStorage.getItem(WAREHOUSE_INVITE_KEY) || ''; } catch { return ''; } });
  const [invite, setInvite] = useState(null);
  const [notice, setNotice] = useState('');
  const url = `/api/partner/client-invitations/${encodeURIComponent(token)}`;
  const finish = text => {
    try { sessionStorage.removeItem(WAREHOUSE_INVITE_KEY); } catch {}
    setNotice(text);
    setInvite(null);
    setToken('');
  };
  const done = ({ warehouse, main, needsRules }) => finish(main
    ? `You are connected to ${warehouse}. ${main} still gets all your orders until you set the export rules for ${warehouse} in Warehouses.`
    : needsRules ? `You are connected to ${warehouse}. Set its export rules in Warehouses, so it gets the right orders.`
    : `You are connected to ${warehouse}. It receives your orders when you press Send in Warehouses.`);
  const connect = async useThisAccount => {
    const { ok, data } = await api('POST', `${url}/accept`, { useThisAccount });
    if (ok) { done(data); return { success:true }; }
    return { error:data?.error || 'Could not connect. Please try again.' };
  };
  const same = !!user && !!invite && user.email.toLowerCase() === invite.email.toLowerCase();

  useEffect(() => {
    if (!token) return;
    api('GET', `${url}/details`).then(({ ok, data }) => {
      if (!ok) finish('The invitation could not be opened. Please open the link in your email again.');
      else if (data.state !== 'open') finish(WAREHOUSE_INVITE_CLOSED[data.state](data.warehouse));
      else setInvite(data);
    }).catch(() => finish('The invitation could not be opened. Please open the link in your email again.'));
  }, []);

  useEffect(() => {
    if (!same) return;
    connect(false).then(result => { if (result.error) finish(result.error); }).catch(() => finish('Could not connect. Please open the link in your email again.'));
  }, [same]);

  // The next person to sign in on this page has nothing to do with it.
  useEffect(() => (user ? () => setNotice('') : undefined), [user?.email]);

  return {
    notice, invite, busy:!!token && (!invite || same),
    join: async (email, password) => {
      const { ok, data } = await api('POST', `${url}/signup`, { password });
      if (!ok) return { error:data?.error || 'Could not create the account.' };
      window.OmnifillAnalytics?.trackRegistration?.({ content_name:'Warehouse invitation' });
      await refreshAuth(); // Signed in now, and connecting again changes nothing.
      return { success:true };
    },
    connect: () => connect(true),
    decline: async () => {
      const { ok, data } = await api('POST', `${url}/decline`, {});
      if (!ok) return { error:data?.error || 'Could not decline the invitation.' };
      finish(WAREHOUSE_INVITE_CLOSED.declined(invite.warehouse));
      return { success:true };
    },
  };
};

// The screen itself is shared by all three portals: see 00a-auth-screen.js.
const AuthScreen = props => {
  const [switchAccount] = useState(() => consumePendingAccountSwitch());
  const [trialIntent] = useState(() => new URLSearchParams(window.location.search).get('onboarding') === 'seller');
  const [asked] = useState(planAskedInAddress);
  useEffect(() => {
    if (!asked) return;
    try { sessionStorage.setItem(PLAN_ASKED_KEY, JSON.stringify({ ...asked, at:Date.now() })); } catch {}
  }, []);
  const offer = asked?.buy ? `For ${PLANS_TO_BUY[asked.buy]}. You pay on the next page.` : '';
  const SharedAuthScreen = window.OmnifillAuthScreen;
  return <SharedAuthScreen {...props} initialEmail={switchAccount?.email || ''} initialSignup={(trialIntent || !!offer) && !switchAccount} offer={offer}/>;
};

// ─── SUBSCRIPTION WALL ─────────────────────────────────────────

