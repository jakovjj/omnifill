import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  verifyPkceS256,
  validateRedirectUri,
  redirectUriMatches,
  normalizeClientRegistration,
  parseScopeParam,
  renderOAuthConsent,
  renderOAuthBounce,
  renderOAuthLogin,
  OAUTH_CONTINUE_PARAM,
} from '../agent-oauth.js';

test('PKCE S256 accepts the matching verifier only', () => {
  const verifier = 'a'.repeat(43) + '-._~XYZ';
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  assert.equal(verifyPkceS256(verifier, challenge), true);
  assert.equal(verifyPkceS256(verifier + 'x', challenge), false);
  assert.equal(verifyPkceS256('short', challenge), false);
  assert.equal(verifyPkceS256('', ''), false);
});

test('redirect URIs must be https or loopback http', () => {
  assert.equal(validateRedirectUri('https://chatgpt.com/connector_platform_oauth_redirect').ok, true);
  assert.equal(validateRedirectUri('http://localhost:33418/callback').ok, true);
  assert.equal(validateRedirectUri('http://127.0.0.1/cb').ok, true);
  assert.equal(validateRedirectUri('http://evil.example/cb').ok, false);
  assert.equal(validateRedirectUri('https://x.example/cb#frag').ok, false);
  assert.equal(validateRedirectUri('https://user:pw@x.example/cb').ok, false);
  assert.equal(validateRedirectUri('javascript:alert(1)').ok, false);
});

test('redirect matching is exact except for loopback ports', () => {
  const registered = ['https://claude.ai/api/mcp/auth_callback', 'http://localhost:5000/callback'];
  assert.equal(redirectUriMatches(registered, 'https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(redirectUriMatches(registered, 'https://claude.ai/api/mcp/auth_callback?x=1'), false);
  assert.equal(redirectUriMatches(registered, 'https://claude.ai.evil.example/api/mcp/auth_callback'), false);
  assert.equal(redirectUriMatches(registered, 'http://localhost:61234/callback'), true);
  assert.equal(redirectUriMatches(registered, 'http://localhost:61234/other'), false);
});

test('client registration validates metadata', () => {
  const ok = normalizeClientRegistration({ client_name: 'ChatGPT', redirect_uris: ['https://chatgpt.com/cb'] });
  assert.equal(ok.ok, true);
  assert.equal(ok.client.authMethod, 'none');
  assert.deepEqual(ok.client.grantTypes, ['authorization_code', 'refresh_token']);
  assert.equal(normalizeClientRegistration({ redirect_uris: [] }).ok, false);
  assert.equal(normalizeClientRegistration({ redirect_uris: ['http://evil.example/cb'] }).ok, false);
  assert.equal(normalizeClientRegistration({ redirect_uris: ['https://a.example/cb'], grant_types: ['client_credentials'] }).ok, false);
  assert.equal(normalizeClientRegistration({ redirect_uris: ['https://a.example/cb'], token_endpoint_auth_method: 'private_key_jwt' }).ok, false);
});

test('scope parameter keeps only known scopes', () => {
  assert.deepEqual(parseScopeParam('orders.read  bogus orders.write,orders.read', ['orders.read', 'orders.write']), ['orders.read', 'orders.write']);
  assert.deepEqual(parseScopeParam('', ['orders.read']), []);
});

test('consent page escapes client-controlled text', () => {
  const html = renderOAuthConsent({
    clientName: '<script>x</script>',
    redirectHost: 'a.example',
    email: 'o@x.example',
    scopes: [{ id: 'orders.read', access: 'read', label: 'Read orders', detail: 'd', riskLevel: 'low' }],
    checked: ['orders.read'],
    workspaceEnabled: true,
    hidden: { state: '"><img src=x>' },
  });
  assert.ok(!html.includes('<script>x</script>'));
  assert.ok(!html.includes('"><img'));
  assert.ok(html.includes('value="orders.read" checked'));
});

test('sign-in pages continue with a same-site navigation, never a reload', () => {
  // A reload keeps the cross-site context, so SameSite=Strict session cookies stay hidden.
  const bounce = renderOAuthBounce();
  const login = renderOAuthLogin({ clientName: 'Claude', dashboardUrl: 'https://dashboard.example/' });
  for (const html of [bounce, login]) {
    assert.ok(html.includes(`searchParams.set('${OAUTH_CONTINUE_PARAM}'`));
    assert.ok(html.includes('location.replace('));
    assert.ok(!html.includes('location.reload'));
  }
});
