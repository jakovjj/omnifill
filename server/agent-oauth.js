// OAuth 2.1 helpers for MCP clients that cannot send a static bearer token
// (ChatGPT connectors, claude.ai custom connectors). Authorization code + PKCE
// (S256 only), dynamic client registration, rotating refresh tokens.
// Pure functions only; storage and routes live in index.js.

import { createHash, timingSafeEqual } from 'node:crypto';

const OAUTH_ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
const OAUTH_REFRESH_TOKEN_TTL_DAYS = 90;
const OAUTH_CODE_TTL_SECONDS = 10 * 60;
const OAUTH_MAX_REDIRECT_URIS = 10;

const sha256Hex = value => createHash('sha256').update(String(value || '')).digest('hex');

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && timingSafeEqual(left, right);
};

const verifyPkceS256 = (verifier, challenge) => {
  const value = String(verifier || '');
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(value)) return false;
  return safeEqual(createHash('sha256').update(value).digest('base64url'), challenge);
};

// Registered redirect URIs must be https, or http on a loopback host for
// desktop/CLI clients. No fragments, no credentials.
const validateRedirectUri = raw => {
  let url;
  try {
    url = new URL(String(raw || ''));
  } catch {
    return { ok: false, reason: 'redirect_uri is not a valid URL' };
  }
  if (url.hash) return { ok: false, reason: 'redirect_uri must not contain a fragment' };
  if (url.username || url.password) return { ok: false, reason: 'redirect_uri must not contain credentials' };
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol === 'https:') return { ok: true, uri: url.toString() };
  if (url.protocol === 'http:' && loopback) return { ok: true, uri: url.toString() };
  return { ok: false, reason: 'redirect_uri must use https (or http on localhost)' };
};

// Loopback redirects may use any port (RFC 8252 §7.3); everything else must match exactly.
const redirectUriMatches = (registered, requested) => {
  if (!Array.isArray(registered)) return false;
  let req;
  try { req = new URL(String(requested || '')); } catch { return false; }
  return registered.some(item => {
    if (item === requested) return true;
    let reg;
    try { reg = new URL(item); } catch { return false; }
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(reg.hostname);
    return loopback && reg.protocol === 'http:' && req.protocol === 'http:'
      && reg.hostname === req.hostname && reg.pathname === req.pathname && reg.search === req.search;
  });
};

const normalizeClientRegistration = body => {
  const input = body && typeof body === 'object' ? body : {};
  const redirectUris = Array.isArray(input.redirect_uris) ? input.redirect_uris : [];
  if (!redirectUris.length) return { ok: false, error: 'invalid_redirect_uri', description: 'At least one redirect_uri is required' };
  if (redirectUris.length > OAUTH_MAX_REDIRECT_URIS) return { ok: false, error: 'invalid_redirect_uri', description: 'Too many redirect_uris' };
  const uris = [];
  for (const raw of redirectUris) {
    const checked = validateRedirectUri(raw);
    if (!checked.ok) return { ok: false, error: 'invalid_redirect_uri', description: checked.reason };
    uris.push(String(raw));
  }
  const grantTypes = Array.isArray(input.grant_types) && input.grant_types.length ? input.grant_types.map(String) : ['authorization_code', 'refresh_token'];
  if (grantTypes.some(type => !['authorization_code', 'refresh_token'].includes(type))) {
    return { ok: false, error: 'invalid_client_metadata', description: 'Only authorization_code and refresh_token grants are supported' };
  }
  const responseTypes = Array.isArray(input.response_types) && input.response_types.length ? input.response_types.map(String) : ['code'];
  if (responseTypes.some(type => type !== 'code')) return { ok: false, error: 'invalid_client_metadata', description: 'Only the code response type is supported' };
  const authMethod = String(input.token_endpoint_auth_method || 'none');
  if (!['none', 'client_secret_post', 'client_secret_basic'].includes(authMethod)) {
    return { ok: false, error: 'invalid_client_metadata', description: 'Unsupported token_endpoint_auth_method' };
  }
  const clientName = String(input.client_name || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'MCP client';
  return { ok: true, client: { redirectUris: uris, grantTypes, responseTypes, authMethod, clientName } };
};

const parseScopeParam = (value, knownScopes) => {
  const known = new Set(knownScopes);
  return [...new Set(String(value || '').split(/[\s,]+/).map(item => item.trim()).filter(item => known.has(item)))];
};

const authorizationServerMetadata = ({ issuer, scopes }) => ({
  issuer,
  authorization_endpoint: `${issuer}/api/oauth/authorize`,
  token_endpoint: `${issuer}/api/oauth/token`,
  registration_endpoint: `${issuer}/api/oauth/register`,
  revocation_endpoint: `${issuer}/api/oauth/revoke`,
  response_types_supported: ['code'],
  response_modes_supported: ['query'],
  grant_types_supported: ['authorization_code', 'refresh_token'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  revocation_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  scopes_supported: scopes,
  authorization_response_iss_parameter_supported: true,
  service_documentation: `${issuer.replace('dashboard.', '')}/docs`,
});

const protectedResourceMetadata = ({ resource, issuer, scopes }) => ({
  resource,
  authorization_servers: [issuer],
  scopes_supported: scopes,
  bearer_methods_supported: ['header'],
  resource_name: 'Omnifill',
});

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const PAGE_STYLE = `
  *{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;background:#F4F7FB;color:#1A1A2E}
  main{max-width:560px;margin:40px auto;padding:0 16px}
  .card{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:22px;display:grid;gap:14px}
  h1{font-size:20px;margin:0}p{margin:0;font-size:14px;line-height:1.5;color:#374151}
  .muted{color:#6B7280;font-size:12px}.brand{font-weight:900;font-size:18px;color:#16A34A}.brand span{color:#006FDD}
  label.scope{display:grid;grid-template-columns:18px 1fr;gap:9px;border:1px solid #E5E7EB;border-radius:8px;padding:9px;cursor:pointer}
  label.scope b{font-size:13px}label.scope small{display:block;color:#6B7280;font-size:12px;margin-top:2px;line-height:1.35}
  .risk{font-size:10px;font-weight:900;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:5px;padding:1px 5px;margin-left:6px}
  .row{display:flex;gap:8px;flex-wrap:wrap}
  button,.btn{border-radius:8px;padding:10px 14px;font-size:14px;font-weight:800;cursor:pointer;border:1px solid #D1D5DB;background:#fff;color:#374151;text-decoration:none;display:inline-block}
  button.primary{background:#006FDD;border-color:#006FDD;color:#fff}
  input[type=email],input[type=password],input[type=text]{width:100%;border:1px solid #D1D5DB;border-radius:8px;padding:10px;font-size:14px}
  .error{color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:10px;font-size:13px;font-weight:700}
  h2{font-size:13px;margin:6px 0 0;color:#374151}
`;

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title><style>${PAGE_STYLE}</style></head><body><main><div class="card"><div class="brand">Omni<span>fill</span></div>${body}</div></main></body></html>`;

// The dashboard session cookie is SameSite=Strict. When this page is reached from
// another site (claude.ai, chatgpt.com) the browser does not send it, and a plain
// reload keeps that cross-site context. A navigation started by this page itself
// is same-site, so the cookie is sent. OAUTH_CONTINUE_PARAM marks that hop.
const OAUTH_CONTINUE_PARAM = 'omn_continue';
const CONTINUE_SCRIPT = `const omnifillContinue = () => { const url = new URL(location.href); url.searchParams.set('${OAUTH_CONTINUE_PARAM}', String(Date.now())); location.replace(url.toString()); };`;

const renderOAuthBounce = () => page('Connecting to Omnifill', `
  <h1>Connecting…</h1>
  <p>Checking your Omnifill sign-in. <a href="" id="go">Continue</a> if nothing happens.</p>
  <script>${CONTINUE_SCRIPT} document.getElementById('go').addEventListener('click', event => { event.preventDefault(); omnifillContinue(); }); omnifillContinue();</script>`);

const renderOAuthError = message => page('Omnifill authorization', `<h1>Cannot connect</h1><p>${escapeHtml(message)}</p>`);

// Sign-in form that talks to the regular auth API, then reloads this page.
const renderOAuthLogin = ({ clientName, dashboardUrl }) => page('Sign in to Omnifill', `
  <h1>Sign in to connect ${escapeHtml(clientName)}</h1>
  <p>${escapeHtml(clientName)} wants to access your Omnifill workspace. Sign in first.</p>
  <div id="err" class="error" hidden></div>
  <form id="login" style="display:grid;gap:10px">
    <input type="email" name="identifier" placeholder="Email" autocomplete="username" required>
    <input type="password" name="password" placeholder="Password" autocomplete="current-password" required>
    <button class="primary" type="submit">Sign in</button>
  </form>
  <form id="mfa" style="display:none;gap:10px">
    <p>Enter the code from your authenticator app.</p>
    <input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" required>
    <button class="primary" type="submit">Verify</button>
  </form>
  <p class="muted">Use Google sign-in? <a href="${escapeHtml(dashboardUrl)}" target="_blank" rel="noopener">Sign in on the dashboard</a> in a new tab, then <a href="" id="continue">continue here</a>.</p>
  <script>
    ${CONTINUE_SCRIPT}
    document.getElementById('continue').addEventListener('click', event => { event.preventDefault(); omnifillContinue(); });
    const err = document.getElementById('err');
    let mfaToken = '';
    const post = (path, body) => fetch(path, { method:'POST', credentials:'same-origin', headers:{ 'content-type':'application/json' }, body:JSON.stringify(body) })
      .then(async res => ({ status:res.status, data:await res.json().catch(() => ({})) }));
    const fail = message => { err.textContent = message || 'Sign-in failed.'; err.hidden = false; };
    document.getElementById('login').addEventListener('submit', async event => {
      event.preventDefault(); err.hidden = true;
      const form = new FormData(event.target);
      const { status, data } = await post('/api/auth/login', { identifier:form.get('identifier'), password:form.get('password') });
      if (status === 202 && data.mfaRequired) {
        mfaToken = data.mfaToken;
        event.target.style.display = 'none';
        document.getElementById('mfa').style.display = 'grid';
        return;
      }
      if (status >= 200 && status < 300) return omnifillContinue();
      fail(data.error);
    });
    document.getElementById('mfa').addEventListener('submit', async event => {
      event.preventDefault(); err.hidden = true;
      const form = new FormData(event.target);
      const { status, data } = await post('/api/auth/2fa/verify', { mfaToken, code:form.get('code') });
      if (status >= 200 && status < 300) return omnifillContinue();
      fail(data.error);
    });
  </script>`);

const renderOAuthConsent = ({ clientName, redirectHost, email, scopes, checked, workspaceEnabled, hidden }) => {
  const scopeRows = access => scopes.filter(scope => scope.access === access).map(scope => `
    <label class="scope"><input type="checkbox" name="scope" value="${escapeHtml(scope.id)}"${checked.includes(scope.id) ? ' checked' : ''}>
      <span><b>${escapeHtml(scope.label)}</b>${scope.riskLevel === 'high' ? '<span class="risk">High risk</span>' : ''}<small>${escapeHtml(scope.detail)}</small></span>
    </label>`).join('');
  const hiddenInputs = Object.entries(hidden).map(([key, value]) => `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value)}">`).join('');
  return page('Connect to Omnifill', `
    <h1>Connect ${escapeHtml(clientName)} to Omnifill</h1>
    <p><b>${escapeHtml(clientName)}</b> (${escapeHtml(redirectHost)}) wants to act in the Omnifill workspace of <b>${escapeHtml(email)}</b>.</p>
    <p class="muted">Writes follow your approval settings in Settings → AI and API: they either run right away or wait for you to approve them. You can disconnect this app there at any time.${workspaceEnabled ? '' : ' Approving also turns on agent access for this workspace.'}</p>
    <form method="post" action="/api/oauth/authorize" style="display:grid;gap:8px">
      ${hiddenInputs}
      <h2>Read</h2>${scopeRows('read')}
      <h2>Write</h2>${scopeRows('write')}
      <div class="row" style="margin-top:8px">
        <button class="primary" type="submit" name="decision" value="approve">Allow access</button>
        <button type="submit" name="decision" value="deny">Cancel</button>
      </div>
    </form>`);
};

export {
  OAUTH_ACCESS_TOKEN_TTL_SECONDS,
  OAUTH_REFRESH_TOKEN_TTL_DAYS,
  OAUTH_CODE_TTL_SECONDS,
  sha256Hex,
  safeEqual,
  verifyPkceS256,
  validateRedirectUri,
  redirectUriMatches,
  normalizeClientRegistration,
  parseScopeParam,
  authorizationServerMetadata,
  protectedResourceMetadata,
  OAUTH_CONTINUE_PARAM,
  renderOAuthBounce,
  renderOAuthError,
  renderOAuthLogin,
  renderOAuthConsent,
};
